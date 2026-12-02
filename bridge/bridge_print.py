# language: Python, file: bridge/bridge_print.py, target: Windows 10/11 desktop
# Bridge struk desktop — 100% kompatibel dgn frontend PrintStruk.tsx (mode cleanter).
# Kirim ESC/POS mentah via spooler Windows (datatype RAW) → driver TIDAK merender
# apa pun → bug halaman kosong CSS print tidak relevan di jalur ini.
# Deps: pip install pywin32
import argparse
import json
import logging
import sys
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

try:
    import win32print
except ImportError:
    print("pywin32 belum terpasang. Jalankan: pip install pywin32")
    sys.exit(1)

VERSION = "1.0.0"
LOG = logging.getLogger("bridge")

# ============================================================
# KONSTANTA ESC/POS
# ============================================================
ESC, GS = b"\x1b", b"\x1d"
PRINTER_STATUS_PAUSED  = 0x00000001
PRINTER_STATUS_ERROR   = 0x00000002
PRINTER_STATUS_OFFLINE = 0x00000080

ALIGN = {"left": b"\x1ba\x00", "center": b"\x1ba\x01", "right": b"\x1ba\x02"}
BOLD_ON, BOLD_OFF     = b"\x1bE\x01", b"\x1bE\x00"
SIZE_NORMAL, SIZE_LARGE = b"\x1d!\x00", b"\x1d!\x11"   # GS ! — normal vs 2x lebar+tinggi
CUT_FULL = b"\x1dV\x00"                                # GS V 0 — auto-cutter penuh

def detect_columns(name: str) -> int:
    """Lebar kolom karakter dari nama printer. 58mm→32, 80mm→48 (default 80)."""
    n = (name or "").lower()
    if "58" in n:
        return 32
    if "80" in n:
        return 48
    return 48

def _enc(s: str) -> bytes:
    # Thermal latin umum: ASCII aman; karakter aneh diganti, tidak pernah crash
    return str(s).encode("ascii", "replace")

# ============================================================
# RENDER CONTENT (JSON frontend) → BYTES ESC/POS
# Kontrak mengikuti buildReceipt() di PrintStruk.tsx:
#   text    {text, align, bold, size}
#   row     {left, right, bold}
#   divider {}
#   feed    {lines}
# ============================================================
def render_content(content: list, columns: int) -> bytes:
    buf = bytearray()
    buf += ESC + b"@"                       # ESC @ — reset state printer
    for el in content:
        t = el.get("type")
        if t == "text":
            buf += ALIGN.get(el.get("align", "left"), ALIGN["left"])
            buf += BOLD_ON if el.get("bold") else BOLD_OFF
            buf += SIZE_LARGE if el.get("size") == "large" else SIZE_NORMAL
            buf += _enc(el.get("text", "")) + b"\n"
            buf += BOLD_OFF + SIZE_NORMAL  # jangan bocor ke baris berikutnya
        elif t == "row":
            buf += ALIGN["left"]
            buf += BOLD_ON if el.get("bold") else BOLD_OFF
            left, right = str(el.get("left", "")), str(el.get("right", ""))
            if len(left) + len(right) >= columns:
                # terlalu panjang utk satu baris → turun 2 baris, kanan rata kanan
                buf += _enc(left) + b"\n"
                buf += ALIGN["right"] + _enc(right) + b"\n"
            else:
                pad = " " * (columns - len(left) - len(right))
                buf += _enc(left + pad + right) + b"\n"
            buf += BOLD_OFF
        elif t == "divider":
            buf += _enc("-" * columns) + b"\n"
        elif t == "feed":
            buf += b"\n" * max(1, int(el.get("lines", 1)))
        else:
            LOG.warning("tipe konten tidak dikenal, dilewati: %r", t)
    return bytes(buf)

# ============================================================
# SPOOLER WINDOWS
# ============================================================
class Spooler:
    def __init__(self, printer_name=None, columns=None, mock=False):
        self.printer_name = printer_name
        self.columns = columns
        self.mock = mock

    def resolve(self):
        """(nama_printer, columns)."""
        if self.mock and not self.printer_name:
            return "MOCK-PRINTER", self.columns or 48
        name = self.printer_name or win32print.GetDefaultPrinter()
        return name, self.columns or detect_columns(name)

    def status(self):
        """(connected, name, problem) — problem pakai kode ERROR_LABEL frontend."""
        if self.mock:
            return True, "MOCK-PRINTER", None
        try:
            name, _ = self.resolve()
            h = win32print.OpenPrinter(name)
        except Exception:
            return False, None, "printer_not_connected"
        try:
            flags = win32print.GetPrinter(h, 2)["Status"]
        finally:
            win32print.ClosePrinter(h)
        if flags & (PRINTER_STATUS_OFFLINE | PRINTER_STATUS_ERROR | PRINTER_STATUS_PAUSED):
            return False, name, "printer_unreachable"
        return True, name, None

    def send_raw(self, data: bytes, title="Struk POS"):
        """Kirim byte mentah ke antrean print — datatype RAW, driver tidak merender."""
        if self.mock:
            print("MOCK bytes:", data.hex(" "))
            return
        name, _ = self.resolve()
        h = win32print.OpenPrinter(name)
        try:
            win32print.StartDocPrinter(h, 1, (title, None, "RAW"))
            try:
                win32print.StartPagePrinter(h)
                win32print.WritePrinter(h, data)
                win32print.EndPagePrinter(h)
            finally:
                win32print.EndDocPrinter(h)
        finally:
            win32print.ClosePrinter(h)

# ============================================================
# HTTP SERVER — protokol Cleanter (kompatibel PrintStruk.tsx)
# GET  /health → {status, version, printer:{connected,name,address,problem}}
# POST /print  → {cut, content:[...]} → {jobId}
# Error body memakai field `error` + `fix` sesuai catch(e) frontend.
# ============================================================
class Handler(BaseHTTPRequestHandler):
    spooler: Spooler = None  # diinjeksi server saat start

    # ---- CORS: WAJIB — halaman web (5173/4173) fetch localhost:9100 ----
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def _json(self, code: int, payload: dict):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/health":
            self._json(404, {"detail": "not found"})
            return
        connected, name, problem = self.spooler.status()
        self._json(200, {
            "status": "ok" if connected else "degraded",
            "version": VERSION,
            "printer": {
                "connected": connected,
                "name": name,
                "address": "local",
                "problem": problem,
            },
        })

    def do_POST(self):
        if self.path != "/print":
            self._json(404, {"detail": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            req = json.loads(self.rfile.read(length).decode())
        except Exception:
            self._json(400, {"detail": "Body JSON tidak valid"})
            return

        content = req.get("content")
        if not isinstance(content, list) or not content:
            self._json(400, {"detail": "Field `content` wajib array non-kosong"})
            return

        connected, name, problem = self.spooler.status()
        if not connected:
            self._json(503, {
                "detail": f"Printer {name or ''} tidak siap",
                "error": problem or "printer_not_connected",
                "fix": "Cek kabel USB, pastikan printer menyala dan statusnya "
                       "Ready di Windows Settings > Printers.",
            })
            return

        name, columns = self.spooler.resolve()
        data = render_content(content, columns)
        if req.get("cut", False):
            data += CUT_FULL
        try:
            self.spooler.send_raw(data, title="Struk POS")
        except Exception as e:
            LOG.exception("gagal kirim ke spooler")
            self._json(500, {
                "detail": f"Gagal kirim job: {e}",
                "error": "printer_unreachable",
                "fix": "Restart printer / clear antrean print lalu coba lagi.",
            })
            return
        self._json(200, {"jobId": uuid.uuid4().hex})

    def log_message(self, fmt, *args):
        LOG.debug("%s %s", self.address_string(), fmt % args)

# ============================================================
# ENTRY
# ============================================================
def main():
    p = argparse.ArgumentParser(description="Bridge struk desktop (ESC/POS, port 9100)")
    p.add_argument("--port", type=int, default=9100)
    p.add_argument("--printer", default=None,
                   help="Nama printer Windows (default: printer default system)")
    p.add_argument("--columns", type=int, default=None,
                   help="Override lebar kolom (58mm=32, 80mm=48)")
    p.add_argument("--mock", action="store_true",
                   help="Tanpa hardware — dump byte ke console utk testing")
    p.add_argument("--verbose", action="store_true")
    args = p.parse_args()

    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )

    Handler.spooler = Spooler(
        printer_name=args.printer,
        columns=args.columns,
        mock=args.mock,
    )
    srv = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    LOG.info("Bridge %s siap — http://localhost:%d (printer=%s mock=%s)",
             VERSION, args.port, args.printer or "default", args.mock)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        LOG.info("bridge dimatikan")

if __name__ == "__main__":
    main()
