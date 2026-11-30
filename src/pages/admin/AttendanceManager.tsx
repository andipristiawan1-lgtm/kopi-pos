// language: TSX, file: src/pages/admin/AttendanceManager.tsx
// *kartu QR + riwayat absensi; area cetak pakai trik visibility agar sidebar tidak ikut tercetak*
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

const API = (path: string) =>
  import.meta.env.DEV ? `http://127.0.0.1:8788${path}` : path;

type UserCard = { id: number; name: string; email: string; role: string; is_active: number; card_token: string | null };
type LogRow = { name: string; role: string; log_id: number | null; check_in: number | null; check_out: number | null; status: string | null; work_date?: string };

const th = "p-4 text-sm";
const td = "p-4";
const jakartaToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const fmtTime = (sec: number | null) =>
  sec
    ? new Date(sec * 1000).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })
    : "—";

const Badge = ({ text, cls }: { text: string; cls: string }) => (
  <span className={`text-xs font-bold py-1 px-3 rounded-full ${cls}`}>{text}</span>
);

export default function AttendanceManager() {
  const [tab, setTab] = useState<"cards" | "history">("cards");
  const [cards, setCards] = useState<UserCard[]>([]);
  const [storeName, setStoreName] = useState("Warung Kopi");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [logDate, setLogDate] = useState(jakartaToday());
  const [month, setMonth] = useState("");
  const [message, setMessage] = useState("");

  const fetchCards = () => {
    fetch(API("/api/attendance/cards"))
      .then((res) => res.json())
      .then((data) => data.data && setCards(data.data));
  };
  const fetchLogs = () => {
    const q = month ? `?month=${month}` : `?date=${logDate}`;
    fetch(API(`/api/attendance/history${q}`))
      .then((res) => res.json())
      .then((data) => data.data && setLogs(data.data));
  };

  useEffect(() => {
    fetchCards();
    fetch(API("/api/settings"))
      .then((res) => res.json())
      .then((data) => data.data?.store_name && setStoreName(data.data.store_name));
  }, []);
  useEffect(() => {
    if (tab === "history") fetchLogs();
  }, [tab, logDate, month]);

  const generateToken = async (userId: number) => {
    if (!confirm("Buat token QR baru? Kartu lama akan hangus.")) return;
    const res = await fetch(API("/api/attendance/cards"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setMessage(res.ok ? "Token QR dibuat. Kartu lama tidak berlaku lagi." : "Gagal membuat token.");
    if (res.ok) fetchCards();
  };

  const forceCheckout = async (logId: number) => {
    const res = await fetch(API("/api/attendance/history"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: logId }),
    });
    if (res.ok) {
      setMessage("Karyawan ditandai pulang.");
      fetchLogs();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-root, #print-root * { visibility: visible; }
          #print-root { position: absolute; inset: 0; padding: 0; }
        }
      `}</style>

      <Link to="/admin" className="text-coffee-600 hover:underline text-sm mb-6 block">← Kembali ke Dashboard</Link>

      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold text-coffee-900">Absensi Karyawan</h1>
        <Link to="/admin/absensi/scan" className="bg-coffee-700 text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-coffee-900 shadow-md">
          📷 Buka Scanner
        </Link>
      </div>

      {message && <div className="bg-green-50 text-green-700 p-3 rounded mb-4 text-sm">{message}</div>}

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab("cards")} className={`px-4 py-2 rounded-full text-sm font-bold ${tab === "cards" ? "bg-coffee-700 text-white" : "bg-white border border-coffee-100 text-coffee-700"}`}>Kartu QR</button>
        <button onClick={() => setTab("history")} className={`px-4 py-2 rounded-full text-sm font-bold ${tab === "history" ? "bg-coffee-700 text-white" : "bg-white border border-coffee-100 text-coffee-700"}`}>Riwayat</button>
      </div>

      {tab === "cards" && (
        <>
          <button
            onClick={() => window.print()}
            className="mb-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700"
            disabled={!cards.some((c) => c.card_token)}
          >
            🖨️ Cetak Semua Kartu
          </button>

          <div className="bg-white rounded-xl shadow-sm border border-coffee-100 overflow-hidden mb-6">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className={th}>Nama</th>
                  <th className={th}>Role</th>
                  <th className={th}>Kartu</th>
                  <th className={th}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c) => (
                  <tr key={c.id} className="border-b">
                    <td className={`${td} font-medium`}>{c.name}</td>
                    <td className={`${td} uppercase text-xs font-bold text-coffee-600`}>{c.role}</td>
                    <td className={td}>
                      {c.card_token ? (
                        <Badge text={`••${c.card_token.slice(-6)}`} cls="bg-green-100 text-green-700" />
                      ) : (
                        <Badge text="Belum ada" cls="bg-gray-100 text-gray-500" />
                      )}
                    </td>
                    <td className={td}>
                      <button onClick={() => generateToken(c.id)} className="text-blue-500 text-xs font-bold hover:underline">
                        {c.card_token ? "Buat Ulang QR" : "Buat QR"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div id="print-root">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cards.filter((c) => c.card_token).map((c) => (
                <div
                  key={c.id}
                  className="bg-white border-2 border-coffee-200 rounded-xl p-4 flex items-center gap-4 shadow-sm"
                  style={{ width: "85.6mm", minHeight: "54mm" }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold text-coffee-500 uppercase tracking-wide truncate">{storeName}</p>
                    <p className="text-sm font-bold text-coffee-900 leading-tight">{c.name}</p>
                    <p className="text-[10px] uppercase text-gray-500 font-bold mb-1">{c.role}</p>
                    <p className="text-[8px] text-gray-400 font-mono truncate">ID ••{c.card_token!.slice(-6)}</p>
                  </div>
                  <QRCodeSVG value={c.card_token!} size={110} level="M" />
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "history" && (
        <>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-coffee-100 mb-4 flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-xs mb-1 font-bold text-gray-600">Per Tanggal</label>
              <input type="date" value={logDate} onChange={(e) => { setLogDate(e.target.value); setMonth(""); }} className="border p-2 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs mb-1 font-bold text-gray-600">Atau Per Bulan</label>
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="border p-2 rounded text-sm" />
            </div>
            <p className="text-xs text-gray-500 self-center">
              {month ? "Mode rekap bulanan" : "Yang tidak absen tetap tampil di mode harian"}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-coffee-100 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className={th}>Nama</th>
                  {month && <th className={th}>Tanggal</th>}
                  {!month && <th className={th}>Status</th>}
                  <th className={th}>Masuk</th>
                  <th className={th}>Pulang</th>
                  {month && <th className={th}>Keterangan</th>}
                  {!month && <th className={th}>Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <tr key={i} className="border-b">
                    <td className={`${td} font-medium`}>{log.name}</td>
                    {month && <td className={`${td} text-sm text-gray-600`}>{log.work_date}</td>}
                    {!month && (
                      <td className={td}>
                        {!log.log_id ? (
                          <Badge text="Tidak Absen" cls="bg-red-100 text-red-700" />
                        ) : log.status === "terlambat" ? (
                          <Badge text="Terlambat" cls="bg-amber-100 text-amber-700" />
                        ) : (
                          <Badge text="Hadir" cls="bg-green-100 text-green-700" />
                        )}
                      </td>
                    )}
                    <td className={`${td} text-sm`}>{fmtTime(log.check_in)}</td>
                    <td className={`${td} text-sm`}>{fmtTime(log.check_out)}</td>
                    {month && (
                      <td className={td}>
                        <Badge
                          text={log.status === "terlambat" ? "Terlambat" : "Hadir"}
                          cls={log.status === "terlambat" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}
                        />
                      </td>
                    )}
                    {!month && (
                      <td className={td}>
                        {log.log_id && !log.check_out ? (
                          <button onClick={() => forceCheckout(log.log_id!)} className="text-blue-500 text-xs font-bold hover:underline">
                            Tandai Pulang
                          </button>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

