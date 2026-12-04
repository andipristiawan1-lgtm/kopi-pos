import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

type PaymentLog = {
  id: number;
  app_name: string | null;
  raw_message: string;
  extracted_amount: number | null;
  status: string;
  received_at: number;
};

type PaymentSummary = {
  manual: number;
  pending: number;
};

const payStatusStyle: Record<string, string> = {
  matched: "bg-green-100 text-green-700",
  manual: "bg-amber-100 text-amber-700",
  pending: "bg-blue-100 text-blue-700",
  ignored: "bg-slate-100 text-slate-600",
  duplicate: "bg-purple-100 text-purple-700",
  expired: "bg-red-100 text-red-700",
};

const fmtTime = (sec: number) =>
  new Date(sec * 1000).toLocaleString("id-ID", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0 });
  const [payLogs, setPayLogs] = useState<PaymentLog[]>([]);
  const [paySummary, setPaySummary] = useState<PaymentSummary | null>(null);

  const API = (path: string) =>
    import.meta.env.DEV ? `http://127.0.0.1:8788${path}` : path;

  useEffect(() => {
    fetch(API("/api/admin/dashboard"))
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setStats(data);
      });

    fetch(API("/api/admin/payments"))
      .then((res) => res.json())
      .then((data) => {
        if (data.data) setPayLogs(data.data);
        if (data.summary) setPaySummary(data.summary);
      })
      .catch(() => {});
  }, []);

  const needVerify = paySummary
    ? paySummary.manual + paySummary.pending
    : payLogs.filter((l) => l.status === "manual" || l.status === "pending").length;
  const recentLogs = payLogs.slice(0, 5);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header Halaman */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Ringkasan Hari Ini</h1>
        <p className="text-gray-500 mt-1">Pantau performa Anda secara sekilas.</p>
      </div>

      {/* Kartu Statistik */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-2xl">💰</div>
          <div>
            <p className="text-gray-500 text-sm">Omzet Hari Ini</p>
            <h2 className="text-2xl font-bold text-gray-800">Rp {stats.totalRevenue.toLocaleString("id-ID")}</h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-2xl">🧾</div>
          <div>
            <p className="text-gray-500 text-sm">Total Transaksi</p>
            <h2 className="text-2xl font-bold text-gray-800">{stats.totalOrders}</h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-2xl">⭐</div>
          <div>
            <p className="text-gray-500 text-sm">Status Sistem</p>
            <h2 className="text-2xl font-bold text-gray-800">Online</h2>
          </div>
        </div>
      </div>

      {/* Log Pembayaran Terbaru */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-10">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-bold text-gray-800">Log Pembayaran Terbaru</h3>
            <p className="text-gray-500 text-xs mt-0.5">Notifikasi pembayaran masuk dari MacroDroid</p>
          </div>
          <div className="flex items-center gap-3">
            {needVerify > 0 && (
              <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 animate-pulse">
                {needVerify} perlu verifikasi
              </span>
            )}
            <Link to="/admin/payments" className="text-sm font-bold text-coffee-600 hover:underline">
              Lihat Semua →
            </Link>
          </div>
        </div>

        {recentLogs.length === 0 ? (
          <p className="text-gray-400 text-sm py-4 text-center">Belum ada notifikasi pembayaran.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center gap-4 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {log.app_name || "Notifikasi"}
                    <span className="text-gray-400 font-normal"> · {fmtTime(log.received_at)}</span>
                  </p>
                  <p className="text-xs text-gray-500 truncate">{log.raw_message}</p>
                </div>
                <span className="font-bold text-coffee-800 text-sm whitespace-nowrap">
                  {log.extracted_amount ? `Rp ${log.extracted_amount.toLocaleString("id-ID")}` : "—"}
                </span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${payStatusStyle[log.status] || "bg-slate-100 text-slate-600"}`}>
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info Tambahan */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-2">Selamat Datang di Panel Admin</h3>
        <p className="text-gray-600 text-sm leading-relaxed">
          Gunakan menu di sebelah kiri untuk mengelola kamar, aula, dan pengaturan hotel Anda. 
          Semua perubahan yang Anda lakukan akan langsung terlihat di website.
        </p>
      </div>
    </div>
  );
}