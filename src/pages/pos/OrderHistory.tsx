import { useState, useEffect, Fragment } from "react";
import { Link } from "react-router-dom";
import PrintStruk from "./PrintStruk";

const API = (path: string) =>
  import.meta.env.DEV ? `http://127.0.0.1:8788${path}` : path;

type OrderItem = {
  name: string;
  quantity: number;
  price?: number;
  subtotal?: number;
};
type Order = {
  id: number;
  order_number: string;
  order_type: string;
  table_number: string;
  customer_name: string;
  customer_phone?: string | null;
  status: string;
  total_amount: number;
  payment_method: string;
  unique_code?: number;
  is_paid: boolean;
  created_at: number;
  items: OrderItem[];
};
type StoreProfile = { name: string; address: string; phone: string };

export default function OrderHistory() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);

  // State Filter & Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState(""); // nilai di input, belum dipakai query
  const [search, setSearch] = useState(""); // nilai ter-commit untuk query
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const formatRp = (n?: number) => `Rp ${(n ?? 0).toLocaleString("id-ID")}`;

  // Profil toko untuk header struk
  useEffect(() => {
    fetch(API("/api/settings"))
      .then((res) => res.json())
      .then((data) => {
        if (data.data) {
          setStoreProfile({
            name: data.data.store_name || "Warung Kopi",
            address: data.data.store_address || "",
            phone: data.data.wa_admin || "",
          });
        }
      })
      .catch(() => {});
  }, []);

  const fetchHistory = () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: "10",
      status: status,
      search: search,
    });

    // Filter tanggal boleh satu sisi saja
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    fetch(API(`/api/orders/history?${params}`))
      .then((res) => res.json())
      .then((data) => {
        if (data.data) {
          // is_paid datang dari D1 sebagai 0/1 — normalisasi ke boolean
          setOrders(
            data.data.map((o: Order) => ({ ...o, is_paid: !!o.is_paid })),
          );
          setTotalPages(data.meta?.totalPages ?? 1);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchHistory();
  }, [page, status, search, startDate, endDate]);

  // Handle Pencarian (Enter atau tombol Cari) — commit input ke query
  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      setSearch(searchInput);
      setPage(1); // Reset ke halaman 1 setiap kali mencari
    }
  };

  const applySearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const handleStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "bg-red-100 text-red-700",
      preparing: "bg-yellow-100 text-yellow-700",
      completed: "bg-green-100 text-green-700",
      cancelled: "bg-gray-100 text-gray-700",
    };
    return (
      <span
        className={`px-2 py-1 rounded text-xs font-bold uppercase ${styles[status] || styles.cancelled}`}
      >
        {status}
      </span>
    );
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-coffee-900">
            Riwayat Pesanan
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Lacak semua transaksi warung Anda.
          </p>
        </div>
        <Link
          to="/pos"
          className="bg-coffee-100 text-coffee-700 px-4 py-2 rounded-lg font-bold hover:bg-coffee-200 transition text-sm"
        >
          ← Kembali ke POS
        </Link>
      </div>

      {/* Area Filter */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-coffee-100 mb-6 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Cari No. Pesanan / Nama / No. HP
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ketik lalu Enter..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleSearchKeyPress}
              className="flex-1 border border-gray-300 rounded-lg p-2 text-sm focus:ring-coffee-500 focus:border-coffee-500"
            />
            <button
              onClick={applySearch}
              className="px-4 py-2 bg-coffee-700 text-white rounded-lg text-sm font-bold hover:bg-coffee-800 transition whitespace-nowrap"
            >
              Cari
            </button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="border border-gray-300 rounded-lg p-2 text-sm"
          >
            <option value="all">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="preparing">Diproses</option>
            <option value="completed">Selesai</option>
            <option value="cancelled">Batal</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Dari Tanggal
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-gray-300 rounded-lg p-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Sampai Tanggal
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-gray-300 rounded-lg p-2 text-sm"
          />
        </div>
      </div>

      {/* Tabel Data */}
      <div className="bg-white rounded-xl shadow-sm border border-coffee-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-coffee-50 text-coffee-900 text-sm border-b border-coffee-100">
              <tr>
                <th className="p-4 font-bold">No. Pesanan</th>
                <th className="p-4 font-bold">Waktu</th>
                <th className="p-4 font-bold">Pelanggan</th>
                <th className="p-4 font-bold">Total</th>
                <th className="p-4 font-bold">Status</th>
                <th className="p-4 font-bold">Bayar</th>
                <th className="p-4 font-bold text-center">Aksi </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    Memuat data...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    Tidak ada riwayat pesanan yang cocok.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <Fragment key={order.id}>
                    <tr className="border-b border-gray-100 hover:bg-gray-50 transition">
                      <td className="p-4 font-mono text-sm font-medium">
                        {order.order_number}
                      </td>
                      <td className="p-4 text-sm text-gray-600">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="p-4 text-sm">
                        <p className="font-medium text-gray-900">
                          {order.customer_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.order_type === "dine_in"
                            ? `Meja ${order.table_number}`
                            : "Take-away"}
                        </p>
                        {order.customer_phone && (
                          <p className="text-xs text-gray-400 font-mono">
                            {order.customer_phone}
                          </p>
                        )}
                      </td>
                      <td className="p-4 text-sm font-bold text-gray-900">
                        {formatRp(order.total_amount)}
                      </td>
                      <td className="p-4">{handleStatusBadge(order.status)}</td>
                      <td className="p-4">
                        <span
                          className={`text-xs font-bold ${order.is_paid ? "text-green-600" : "text-red-600"}`}
                        >
                          {order.is_paid ? "✓ Lunas" : "Belum"}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <button
                          onClick={() =>
                            setExpandedRow(
                              expandedRow === order.id ? null : order.id,
                            )
                          }
                          className="text-blue-500 hover:underline text-sm font-medium mr-3"
                        >
                          {expandedRow === order.id ? "Tutup" : "Detail"}
                        </button>
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="text-coffee-700 hover:underline text-sm font-medium"
                        >
                          Struk
                        </button>
                      </td>
                    </tr>
                    {/* Baris Detail (Expand) — panel informatif */}
                    {expandedRow === order.id && (
                      <tr className="bg-blue-50/50">
                        <td
                          colSpan={7}
                          className="p-4 border-b border-blue-100"
                        >
                          <div className="bg-white p-5 rounded-lg border border-blue-100 shadow-sm">
                            <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                              <div>
                                <h4 className="text-sm font-bold text-gray-800">
                                  Detail Pesanan{" "}
                                  <span className="font-mono">
                                    {order.order_number}
                                  </span>
                                </h4>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {formatDate(order.created_at)}
                                </p>
                              </div>
                              <button
                                onClick={() => setSelectedOrder(order)}
                                className="bg-coffee-700 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-coffee-800 transition"
                              >
                                Cetak Ulang Struk
                              </button>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6 mb-5">
                              {/* Info Pelanggan */}
                              <div className="space-y-1 text-sm">
                                <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">
                                  Pelanggan
                                </h5>
                                <p className="font-medium text-gray-900">
                                  {order.customer_name || "-"}
                                </p>
                                {order.customer_phone ? (
                                  <p className="text-gray-600">
                                    No. HP:{" "}
                                    <span className="font-mono">
                                      {order.customer_phone}
                                    </span>
                                  </p>
                                ) : (
                                  <p className="text-xs text-gray-400 italic">
                                    No. HP tidak dicatat saat order
                                  </p>
                                )}
                                <p className="text-gray-600">
                                  {order.order_type === "dine_in"
                                    ? `Dine-in — Meja ${order.table_number}`
                                    : "Take-away"}
                                </p>
                              </div>

                              {/* Info Pembayaran */}
                              <div className="space-y-1 text-sm">
                                <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">
                                  Pembayaran
                                </h5>
                                <p className="text-gray-600">
                                  Metode:{" "}
                                  <span className="font-bold uppercase text-gray-800">
                                    {order.payment_method}
                                  </span>
                                </p>
                                <p className="text-gray-600">
                                  Status Bayar:{" "}
                                  <span
                                    className={`font-bold ${order.is_paid ? "text-green-600" : "text-red-600"}`}
                                  >
                                    {order.is_paid ? "Lunas" : "Belum Dibayar"}
                                  </span>
                                </p>
                                {order.unique_code ? (
                                  <p className="text-gray-600">
                                    Kode Unik Transfer:{" "}
                                    <span className="font-mono">
                                      {order.unique_code}
                                    </span>
                                  </p>
                                ) : null}
                                <p className="font-bold text-gray-900">
                                  Total: {formatRp(order.total_amount)}
                                </p>
                              </div>
                            </div>

                            {/* Rincian Menu */}
                            <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">
                              Rincian Menu
                            </h5>
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-xs text-gray-500 uppercase border-b border-gray-200">
                                  <th className="py-1 font-bold">Menu</th>
                                  <th className="py-1 font-bold text-center w-16">
                                    Qty
                                  </th>
                                  <th className="py-1 font-bold text-right w-24">
                                    Harga
                                  </th>
                                  <th className="py-1 font-bold text-right w-28">
                                    Subtotal
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {order.items.map((item, idx) => (
                                  <tr
                                    key={idx}
                                    className="border-b border-gray-100"
                                  >
                                    <td className="py-1.5 text-gray-700">
                                      {item.name}
                                    </td>
                                    <td className="py-1.5 text-center text-gray-600">
                                      {item.quantity}
                                    </td>
                                    <td className="py-1.5 text-right text-gray-600">
                                      {item.price !== undefined
                                        ? formatRp(item.price)
                                        : "—"}
                                    </td>
                                    <td className="py-1.5 text-right font-medium text-gray-800">
                                      {item.subtotal !== undefined
                                        ? formatRp(item.subtotal)
                                        : "—"}
                                    </td>
                                  </tr>
                                ))}
                                <tr className="border-t-2 border-gray-300">
                                  <td
                                    colSpan={3}
                                    className="py-2 font-bold text-gray-900"
                                  >
                                    Total
                                  </td>
                                  <td className="py-2 text-right font-bold text-gray-900">
                                    {formatRp(order.total_amount)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-gray-50 p-4 border-t border-coffee-100 flex justify-between items-center">
          <span className="text-sm text-gray-500">
            Halaman {page} dari {totalPages || 1}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 border border-gray-300 rounded bg-white text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || totalPages === 0}
              className="px-3 py-1 border border-gray-300 rounded bg-white text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>

      {/* Modal Cetak Ulang Struk */}
      {selectedOrder && (
        <PrintStruk
          order={selectedOrder}
          store={storeProfile || undefined}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}
