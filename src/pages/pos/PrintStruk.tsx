"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  getPrintMode,
  getPrintPaper,
  type PrintMode,
  type PrintPaper,
} from "./printerSettings";

// ============================================================
// CONFIG
// ============================================================
const BRIDGE_URL = "http://localhost:9100";

// ============================================================
// TYPES
// ============================================================
type StoreProfile = {
  name?: string;
  address?: string;
  phone?: string;
};

type HealthResponse = {
  status: string;
  version?: string;
  printer: {
    connected: boolean;
    name?: string;
    address?: string;
    problem?: string | null;
  };
};

type PrintStrukProps = {
  order: any;
  store?: StoreProfile;
  onClose: () => void;
};

// ============================================================
// DEFAULT STORE (fallback)
// ============================================================
const DEFAULT_STORE: Required<StoreProfile> = {
  name: "PRINT STRUK",
  address: "Jl. Raya Belitang No. 123",
  phone: "0812-3456-7890",
};

function resolveStore(store?: StoreProfile): Required<StoreProfile> {
  return {
    name: store?.name?.trim() || DEFAULT_STORE.name,
    address: store?.address?.trim() || DEFAULT_STORE.address,
    phone: store?.phone?.trim() || DEFAULT_STORE.phone,
  };
}

// ============================================================
// FORMAT JAM — SELALU WIB (Asia/Jakarta)
// ============================================================
function formatJakarta(unixTs: number): string {
  return new Date(unixTs * 1000).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ============================================================
// BRIDGE API (Cleanter)
// ============================================================
async function getHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetch(`${BRIDGE_URL}/health`, {
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function sendPrint(content: unknown[]): Promise<{ jobId?: string }> {
  const res = await fetch(`${BRIDGE_URL}/print`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cut: true, content }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e: any = new Error(err.detail || `HTTP ${res.status}`);
    e.errorCode = err.error;
    e.fix = err.fix;
    throw e;
  }
  return await res.json().catch(() => ({}));
}

// ============================================================
// LABEL ERROR CODE
// ============================================================
const ERROR_LABEL: Record<string, string> = {
  bluetooth_permission_missing: "Izin Bluetooth belum diberikan ke Cleanter",
  bluetooth_disabled: "Bluetooth HP mati",
  printer_not_connected: "Belum pilih printer di Cleanter",
  printer_not_paired: "Printer tidak ter-pairing",
  printer_unreachable: "Printer tidak merespon",
};

// ============================================================
// RECEIPT BUILDER
// ============================================================
function buildReceipt(order: any, store: Required<StoreProfile>): unknown[] {
  const b: unknown[] = [];

  // ---------- HEADER ----------
  b.push({
    type: "text",
    text: store.name.toUpperCase(),
    align: "center",
    bold: true,
    size: "large",
  });
  b.push({ type: "text", text: store.address, align: "center", size: "small" });
  b.push({ type: "text", text: `Telp: ${store.phone}`, align: "center", size: "small" });
  b.push({ type: "divider" });

  // ---------- INFO PESANAN ----------
  b.push({ type: "row", left: "No. Pesanan", right: order.order_number || "-" });
  b.push({ type: "row", left: "Waktu", right: formatJakarta(order.created_at) });

  let tipe = "Take-away";
  if (order.order_type === "hotel") tipe = "Reservasi Kamar";
  else if (order.order_type === "booking") tipe = `Booking Aula ${order.table_number || "-"}`;
  else if (order.order_type === "dine_in") tipe = `Dine-in (Meja ${order.table_number || "-"})`;
  b.push({ type: "row", left: "Tipe", right: tipe });

  if (order.order_type === "hotel") {
    b.push({ type: "row", left: "Check-in", right: order.check_in || "-" });
    b.push({ type: "row", left: "Check-out", right: order.check_out || "-" });
    b.push({
      type: "row",
      left: "Tamu",
      right: `${order.adults || 0} Dewasa, ${order.children || 0} Anak`,
    });
  } else if (order.order_type === "booking") {
    b.push({ type: "row", left: "Tanggal", right: order.booking_date || "-" });
    b.push({ type: "row", left: "Jam Mulai", right: order.booking_time || "-" });
  }

  b.push({ type: "row", left: "Pelanggan", right: order.customer_name || "-" });
  if (order.customer_phone) {
    b.push({ type: "row", left: "No. HP", right: order.customer_phone });
  }
  b.push({
    type: "row",
    left: "Metode",
    right: (order.payment_method || "-").toUpperCase(),
  });
  b.push({
    type: "row",
    left: "Status",
    right: order.is_paid ? "LUNAS" : "BELUM BAYAR",
    bold: true,
  });
  b.push({ type: "divider" });

  // ---------- ITEM ----------
  (order.items || []).forEach((item: any) => {
    b.push({
      type: "row",
      left: `${item.quantity}x ${item.name}`,
      right: (item.subtotal || 0).toLocaleString("id-ID"),
    });
  });
  b.push({ type: "divider" });

  // ---------- TOTAL ----------
  b.push({
    type: "row",
    left: "TOTAL",
    right: `Rp ${(order.total_amount || 0).toLocaleString("id-ID")}`,
    bold: true,
  });

  // ---------- FOOTER ----------
  b.push({ type: "feed", lines: 1 });
  b.push({ type: "text", text: "Terima Kasih", align: "center", size: "small" });
  b.push({ type: "text", text: "Atas Kunjungan Anda", align: "center", size: "small" });
  b.push({ type: "feed", lines: 3 });

  return b;
}

// ============================================================
// KOMPONEN UTAMA
// ============================================================
export default function PrintStruk({ order, store, onClose }: PrintStrukProps) {
  const resolved = resolveStore(store);
  // Preferensi dari halaman Setting Printer (per perangkat)
  const [mode] = useState<PrintMode>(() => getPrintMode());
  const [paper] = useState<PrintPaper>(() => getPrintPaper());
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checking, setChecking] = useState(true);
  const [printing, setPrinting] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error";
    text: string;
    fix?: string;
    code?: string;
  } | null>(null);

  const refresh = async () => {
    setChecking(true);
    setResult(null);
    const h = await getHealth();
    setHealth(h);
    setChecking(false);
  };

  useEffect(() => {
    // Cek bridge hanya perlu jika mode cleanter
    if (mode === "cleanter") refresh();
  }, []);

  const printViaBrowser = () => {
    window.print();
  };

  const handlePrint = async () => {
    if (!order || printing) return;

    // ---------- GUARD: cegah cetak kalau belum bayar ----------
    if (!order.is_paid) {
      setResult({
        type: "error",
        text: "Tidak bisa mencetak — pesanan belum dibayar",
        fix: "Tandai pesanan sebagai LUNAS terlebih dahulu.",
      });
      return;
    }

    setPrinting(true);
    setResult(null);

    // ---------- ROUTING SESUAI MODE ----------
    if (mode === "browser") {
      // Jalur browser: cetak preview struk via dialog print
      printViaBrowser();
      setPrinting(false);
      setResult({
        type: "success",
        text: "Struk dikirim ke dialog print browser",
      });
      return;
    }

    // Mode cleanter (default): kirim ke printer bluetooth via bridge
    try {
      const content = buildReceipt(order, resolved);
      const res = await sendPrint(content);
      setResult({
        type: "success",
        text: `Struk tercetak${res.jobId ? ` (Job ${res.jobId.slice(0, 8)})` : ""}`,
      });
    } catch (e: any) {
      setResult({
        type: "error",
        text: ERROR_LABEL[e.errorCode] || e.message || "Gagal mencetak",
        fix: e.fix,
        code: e.errorCode,
      });
    } finally {
      setPrinting(false);
    }
  };

  if (!order) return null;

  // ---------- STATUS LOGIC ----------
  const isPaid = !!order.is_paid;
  const bridgeInstalled = !!health;
  const printerReady = !!health?.printer?.connected;
  // Browser: tidak butuh bridge; Cleanter: wajib bridge + printer siap
  const canPrint =
    isPaid && !printing && (mode === "browser" || (bridgeInstalled && printerReady));

  return createPortal(
    <div
      id="print-portal"
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
    >
      {/* ---------- PRINT CSS: jalur browser (window.print) ---------- */}
      {/* Ukuran kertas mengikuti Setting Printer (58mm / 80mm).
          Metode display:none — sembunyikan SEMUA halaman, tampilkan HANYA
          #struk-preview; lebih reliable daripada trik visibility karena
          parent dengan overflow/flex tidak mengganggu layout cetak. */}
      <style>{`
        /* margin @page di-override dialog/driver thermal dan sering
           tidak diterapkan → konten mepet tepi kertas. Jarak tepi
           sepenuhnya pindah ke padding #struk-preview (var --struk-inset)
           yang tidak bisa dioverride siapa pun. */
        @page { size: ${paper}mm auto; margin: 0; }
        @media print {
          body > *:not(#print-portal) { display: none !important; }
          body { margin: 0 !important; background: #fff !important; }
          /* Rantai lebar dikunci ${paper}mm di SEMUA level:
             html → body → .print-root → #struk-preview.
             Kalau ada level lebih lebar dari page box driver,
             Chrome diam-diam shrink seluruh layout → huruf mengecil. */
          html, body { width: ${paper}mm !important; overflow: hidden !important; }
          #print-portal, .print-root, #struk-preview { box-sizing: border-box !important; }
          #print-portal {
            position: static !important;
            display: block !important;
            inset: auto !important;
            background: #fff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .print-root {
            position: static !important;
            display: block !important;
            width: ${paper}mm !important;
            max-width: none !important;
            max-height: none !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
          }
          .print-root > *:not(#struk-preview) { display: none !important; }
          #struk-preview {
            position: static !important;
            width: ${paper}mm !important;
            max-height: none !important;
            overflow: visible !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            background: #fff !important;
          }
          /* Inset aman tepi kertas — SATU-SATUNYA penjaga tepi.
             Zona buta head thermal ~3-5mm per sisi. Ini padding CSS,
             dialog print & driver tidak bisa menimpanya. */
          #print-portal { --struk-inset: 3mm; }
          #struk-preview { padding: 0 var(--struk-inset) !important; }
          /* Lebar konten 100% box murni — TANPA margin negatif.
             margin-left -1pt lama mendorong teks ke zona tak-tercetak
             head thermal → tepi kiri terpotong. Inset sekarang lewat
             padding #struk-preview (var --struk-inset). */
          #struk-preview .font-mono > div,
          #struk-preview .font-mono p {
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            margin-left: 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
          /* Garis pemisah putus-putus: otomatis pas selebar kertas,
             tanpa hardcode karakter "-" yang bisa kepanjangan. */
          #struk-preview .struk-divider {
            border-top: 1px dashed #000 !important;
            margin: 4px 0 !important;
          }
          ${paper === "58" ? `
          /* ---- 58mm: inset khusus + densitas ----
             Klip 2-3pt huruf per sisi pada inset 4mm → page box 58mm
             dipetakan driver ke area cetak ~50mm; box overflow ~4mm per
             sisi, teks harus ditarik lebih dalam. Inset 6mm aman.
             Masih terpotong → 7mm; gutur kelewat lebar → 5mm. */
          #print-portal { --struk-inset: 6mm; }
          /* Asimetris: kiri sudah pas di 6mm, head drift ~1 huruf ke
             kanan → sisi kanan butuh ekstra 2mm agar glyph terakhir utuh. */
          #struk-preview { padding: 0 8mm 0 6mm !important; }
          #struk-preview .font-mono { font-size: 11px !important; line-height: 1.2 !important; }
          #struk-preview .font-mono .text-lg { font-size: 14px !important; line-height: 1.15 !important; }
          #struk-preview .font-mono .text-base { font-size: 13px !important; line-height: 1.2 !important; }
          #struk-preview .font-mono .space-y-1 > :not([hidden]) ~ :not([hidden]) { margin-top: 1px !important; }
          #struk-preview .font-mono .mb-2 { margin-bottom: 2px !important; }
          #struk-preview .font-mono .mb-3 { margin-bottom: 3px !important; }
          #struk-preview .font-mono .mb-4 { margin-bottom: 4px !important; }
          #struk-preview .font-mono .mt-2 { margin-top: 2px !important; }
          #struk-preview .font-mono .mt-4 { margin-top: 4px !important; }
          #struk-preview .font-mono .pt-2 { padding-top: 2px !important; }
          ` : ""}
          #struk-preview * {
            visibility: visible !important;
            color: #000 !important;
            background: transparent !important;
          }
        }
      `}</style>
      <div className="bg-white rounded-lg w-full max-w-sm shadow-xl max-h-[90vh] flex flex-col print-root">

        {/* ---------- STATUS BAR ---------- */}
        <div className="p-3 border-b bg-gray-50 text-xs">
          <p className="font-bold text-gray-700 mb-1">
            Mode: {mode === "browser" ? "Browser" : "Cleanter"} · Kertas:{" "}
            {paper}mm
            <span className="font-normal text-gray-400">
              {" "}
              (diatur di Setting Printer)
            </span>
          </p>
          {mode === "cleanter" &&
            (checking ? (
              <p className="text-gray-500">🔄 Mengecek Cleanter...</p>
            ) : !bridgeInstalled ? (
              <div className="text-red-700">
                <p className="font-bold">❌ Cleanter tidak terdeteksi</p>
                <p className="text-gray-600 mt-1">
                  Install Cleanter di HP Android, lalu buka halaman ini via Chrome.
                  Atau ubah Mode ke Browser di Setting Printer.
                </p>
              </div>
            ) : printerReady ? (
              <p className="text-green-700 font-bold">
                ✅ Siap cetak — {health?.printer.name}
              </p>
            ) : (
              <div className="text-red-700">
                <p className="font-bold">
                  ⚠️ {ERROR_LABEL[health?.printer.problem || ""] || "Printer belum siap"}
                </p>
                {health?.printer.problem && (
                  <p className="text-gray-600 mt-1 font-mono text-[10px]">
                    {health.printer.problem}
                  </p>
                )}
              </div>
            ))}
          {mode === "browser" && (
            <p className="text-gray-500">
              Struk akan dicetak via dialog print browser
              {paper === "58" ? " (pilih kertas 58mm)" : ""}.
            </p>
          )}
        </div>

        {/* ---------- BANNER BELUM BAYAR ---------- */}
        {!isPaid && (
          <div className="mx-4 mt-3 p-3 rounded text-xs bg-red-50 text-red-800 border-2 border-red-300">
            <p className="font-bold flex items-center gap-1">
              🔒 Status: BELUM BAYAR
            </p>
            <p className="mt-1 text-gray-700">
              Struk tidak bisa dicetak sebelum pembayaran dikonfirmasi.
              Tandai pesanan sebagai <b>LUNAS</b> terlebih dahulu.
            </p>
          </div>
        )}

        {/* ---------- PREVIEW STRUK ---------- */}
        <div id="struk-preview" className="p-5 overflow-y-auto flex-1">
          <div className="font-mono text-xs text-black">
            <div className="text-center mb-4">
              <h2 className="font-bold text-lg uppercase">{resolved.name}</h2>
              <p>{resolved.address}</p>
              <p>Telp: {resolved.phone}</p>
              <div className="mt-2 struk-divider"></div>
            </div>

            <div className="mb-2 space-y-1">
              <div className="flex justify-between">
                <span>No. Pesanan</span>
                <span>{order.order_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu</span>
                <span>{formatJakarta(order.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tipe</span>
                <span className="font-bold">
                  {order.order_type === "hotel" && "Reservasi Kamar"}
                  {order.order_type === "booking" && `Booking Aula ${order.table_number}`}
                  {order.order_type === "dine_in" && `Dine-in (Meja ${order.table_number})`}
                  {order.order_type === "take_away" && "Take-away"}
                </span>
              </div>

              {order.order_type === "hotel" && (
                <>
                  <div className="flex justify-between">
                    <span>Check-in</span>
                    <span>{order.check_in || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Check-out</span>
                    <span>{order.check_out || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tamu</span>
                    <span>
                      {order.adults} Dewasa, {order.children} Anak
                    </span>
                  </div>
                </>
              )}

              {order.order_type === "booking" && (
                <>
                  <div className="flex justify-between">
                    <span>Tanggal</span>
                    <span>{order.booking_date || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jam Mulai</span>
                    <span>{order.booking_time || "-"}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span>{order.customer_name}</span>
              </div>

              {order.customer_phone && (
                <div className="flex justify-between">
                  <span>No. HP</span>
                  <span>{order.customer_phone}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Metode</span>
                <span className="font-bold uppercase">
                  {order.payment_method || "-"}
                </span>
              </div>

              <div className="flex justify-between font-bold pt-2 border-t mt-2">
                <span>Status</span>
                <span className={order.is_paid ? "text-green-700" : "text-red-600"}>
                  {order.is_paid ? "LUNAS" : "BELUM BAYAR"}
                </span>
              </div>
            </div>

            <div className="mb-2 struk-divider"></div>

            <div className="mb-3 space-y-1">
              {(order.items || []).map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span>{item.subtotal.toLocaleString("id-ID")}</span>
                </div>
              ))}
            </div>

            <div className="mb-2 struk-divider"></div>

            <div className="flex justify-between font-bold text-base mb-4">
              <span>TOTAL</span>
              <span>Rp {order.total_amount.toLocaleString("id-ID")}</span>
            </div>

            <p className="text-center mt-4">Terima Kasih</p>
            <p className="text-center">Atas Kunjungan Anda</p>
          </div>
        </div>

        {/* ---------- RESULT MESSAGE ---------- */}
        {result && (
          <div
            className={`mx-4 mb-2 p-3 rounded text-xs ${
              result.type === "success"
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            <p className="font-bold">
              {result.type === "success" ? "✅" : "❌"} {result.text}
            </p>
            {result.fix && <p className="mt-1 text-gray-700">💡 {result.fix}</p>}
          </div>
        )}

        {/* ---------- BUTTONS ---------- */}
        <div className="p-4 border-t flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded font-bold hover:bg-gray-200"
          >
            Tutup
          </button>

          {mode === "cleanter" && !printerReady && bridgeInstalled && (
            <button
              onClick={refresh}
              title="Cek ulang status printer"
              className="px-4 py-2 bg-yellow-500 text-white rounded font-bold hover:bg-yellow-600"
            >
              🔄
            </button>
          )}

          {/* SATU TOMBOL CETAK — routing mengikuti Mode di Setting Printer:
              browser → dialog print (ukuran kertas ikut setting),
              cleanter → kirim ke printer bluetooth via Cleanter */}
          <button
            onClick={handlePrint}
            disabled={!canPrint}
            title={
              !isPaid
                ? "Tandai pesanan sebagai LUNAS untuk mencetak struk"
                : mode === "cleanter" && !printerReady
                ? "Printer belum siap"
                : ""
            }
            className={`flex-1 px-4 py-2 text-white rounded font-bold flex items-center justify-center gap-2 ${
              !isPaid
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-coffee-500 hover:bg-coffee-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
            }`}
          >
            {printing ? (
              <>⏳ Mencetak...</>
            ) : !isPaid ? (
              <>🔒 Belum Bayar</>
            ) : (
              <>🖨️ Cetak</>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}