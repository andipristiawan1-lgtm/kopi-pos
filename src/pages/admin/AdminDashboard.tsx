import { useState, useEffect } from "react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0 });

  useEffect(() => {
    const apiUrl = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/admin/dashboard"
      : "/api/admin/dashboard";
    fetch(apiUrl)
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setStats(data);
      });
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header Halaman */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Ringkasan Hari Ini</h1>
        <p className="text-gray-500 mt-1">Pantau performa hotel Anda secara sekilas.</p>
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