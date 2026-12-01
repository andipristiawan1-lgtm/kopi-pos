import { useState, useEffect } from "react";
import PrintStruk from "./PrintStruk";
import AddOrderModal from "./AddOrderModal";
import NewOrderModal from "./NewOrderModal";
import Toast from "../../components/ui/Toast";

type Order = {
  id: number;
  order_number: string;
  order_type: string;
  table_number: string;
  customer_name: string;
  status: string;
  total_amount: number;
  payment_method: string;
  is_paid: boolean;
  created_at: number;
  items: {
    name: string;
    quantity: number;
    price_at_time: number;
    subtotal: number;
  }[];
};

const API = (path: string) =>
  import.meta.env.DEV ? `http://127.0.0.1:8788${path}` : path;

export default function PosDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [addMenuOrderId, setAddMenuOrderId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [storeProfile, setStoreProfile] = useState<{ name: string; address: string; phone: string } | null>(null);

  // FILTER + PAGINATION (client-side; < 100 order per hari aman tanpa query server)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [paidFilter, setPaidFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 9;

  const fetchOrders = () => {
    fetch(API("/api/orders/list"))
      .then((res) => res.json())
      .then((data) => {
        if (data.data)
          // is_paid datang dari D1 sebagai 0/1 — normalisasi ke boolean
          setOrders(data.data.map((o) => ({ ...o, is_paid: !!o.is_paid })));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);

    fetch(API("/api/auth/me"))
      .then((res) => res.json())
      .then(() => {
        // role sudah di-handle AdminLayout; tidak perlu state di sini
      })
      .catch(() => {});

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

    return () => clearInterval(interval);
  }, []);

  const updateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(API(`/api/orders/${id}/status`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        setToast({ message: data.error || "Gagal mengubah status", type: "error" });
        return;
      }

      fetchOrders();
      setToast({ message: "Status berhasil diperbarui.", type: "success" });
    } catch {
      setToast({ message: "Terjadi kesalahan jaringan.", type: "error" });
    }
  };

  const markAsPaid = async (id: number) => {
    await fetch(API(`/api/orders/${id}/pay`), { method: "PATCH" });
    fetchOrders();
  };

  if (loading) return <div className="p-10 text-center">Memuat antrean...</div>;

  // === FILTER PIPELINE ===
  const q = search.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (typeFilter !== "all" && o.order_type !== typeFilter) return false;
    if (paymentFilter !== "all" && o.payment_method !== paymentFilter) return false;
    if (paidFilter !== "all" && (paidFilter === "paid") !== o.is_paid) return false;
    if (q) {
      const hay = [
        o.order_number,
        o.customer_name || "",
        o.table_number || "",
        ...o.items.map((i) => i.name),
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  return (
    <div>
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-coffee-900">Dashboard Kasir (POS)</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsNewOrderOpen(true)}
            className="text-sm bg-coffee-700 text-white px-4 py-2 rounded-full font-bold hover:bg-coffee-900 transition shadow-md"
          >
            + Pesanan Baru
          </button>
          <div className="text-xs font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>{" "}
            Live Antrean
          </div>
        </div>
      </div>

      {/* SEARCH + KATEGORI */}
      <div className="bg-white rounded-xl shadow-sm border border-coffee-100 p-4 mb-6 space-y-3">
        <div className="relative">
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari no. pesanan, nama pelanggan, meja, atau nama menu…"
            className="w-full pl-10 pr-4 py-2.5 border border-coffee-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-coffee-300"
          />
        </div>

        <div className="flex flex-wrap gap-4">
          {/* Kategori Status */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-400 uppercase mr-1">Status</span>
            {[
              { v: "all", l: "Semua" },
              { v: "pending", l: "Pending" },
              { v: "preparing", l: "Proses" },
              { v: "ready", l: "Siap" },
              { v: "completed", l: "Selesai" },
              { v: "cancelled", l: "Batal" },
            ].map((s) => (
              <button
                key={s.v}
                onClick={() => { setStatusFilter(s.v); setPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition ${
                  statusFilter === s.v ? "bg-coffee-700 text-white shadow" : "bg-coffee-50 text-coffee-700 hover:bg-coffee-100"
                }`}
              >
                {s.l}
              </button>
            ))}
          </div>

          {/* Kategori Jenis */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-400 uppercase mr-1">Jenis</span>
            {[
              { v: "all", l: "Semua" },
              { v: "dine_in", l: "Dine-in" },
              { v: "take_away", l: "Take-away" },
              { v: "booking", l: "Booking" },
              { v: "hotel", l: "Meja" },
            ].map((s) => (
              <button
                key={s.v}
                onClick={() => { setTypeFilter(s.v); setPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition ${
                  typeFilter === s.v ? "bg-indigo-600 text-white shadow" : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                }`}
              >
                {s.l}
              </button>
            ))}
          </div>

          {/* Kategori Pembayaran */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-400 uppercase mr-1">Bayar</span>
            {[
              { v: "all", l: "Semua" },
              { v: "cash", l: "Cash" },
              { v: "transfer", l: "Transfer" },
              { v: "ewallet", l: "E-Wallet" },
              { v: "qris", l: "QRIS" },
            ].map((s) => (
              <button
                key={s.v}
                onClick={() => { setPaymentFilter(s.v); setPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition ${
                  paymentFilter === s.v ? "bg-emerald-600 text-white shadow" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                }`}
              >
                {s.l}
              </button>
            ))}
          </div>

          {/* Kategori Status Bayar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-400 uppercase mr-1">Lunas</span>
            {[
              { v: "all", l: "Semua" },
              { v: "paid", l: "Sudah Bayar" },
              { v: "unpaid", l: "Belum Bayar" },
            ].map((s) => (
              <button
                key={s.v}
                onClick={() => { setPaidFilter(s.v); setPage(1); }}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition ${
                  paidFilter === s.v ? "bg-rose-600 text-white shadow" : "bg-rose-50 text-rose-600 hover:bg-rose-100"
                }`}
              >
                {s.l}
              </button>
            ))}
          </div>

          <span className="self-center text-xs text-gray-400 ml-auto">
            {filtered.length} pesanan
          </span>
        </div>
      </div>

      {/* KONTEN */}
      {paged.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl shadow-sm text-gray-500">
          {orders.length === 0
            ? "Belum ada pesanan masuk hari ini."
            : "Tidak ada pesanan yang cocok dengan filter."}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md border border-coffee-100 overflow-hidden">
          <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-3 bg-coffee-50 border-b-2 border-coffee-200 text-[11px] font-bold uppercase text-gray-400 tracking-wide">
            <span className="col-span-2">No. Pesanan</span>
            <span className="col-span-2">Pelanggan</span>
            <span className="col-span-2">Tipe</span>
            <span className="col-span-3">Item</span>
            <span className="col-span-1 text-right">Total</span>
            <span className="col-span-1 text-center">Bayar</span>
            <span className="col-span-1 text-right">Aksi</span>
          </div>

          {paged.map((order) => (
            <div
              key={order.id}
              onClick={() => setDetailOrder(order)}
              className={`grid grid-cols-2 md:grid-cols-12 gap-2 px-4 py-3.5 border-b-2 border-coffee-50 last:border-b-0 items-center cursor-pointer hover:bg-coffee-50/60 transition border-l-4 ${
                order.status === "pending" ? "border-l-red-500" :
                order.status === "preparing" ? "border-l-yellow-500" :
                order.status === "ready" ? "border-l-blue-500" : "border-l-green-500"
              }`}
            >
              {/* No + waktu + status (mobile) */}
              <div className="col-span-2 md:col-span-2 md:block">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-sm text-coffee-900">
                    {order.order_number}
                  </span>
                  {/* Badge tipe di mobile: take_away/hotel/booking */}
                  {order.order_type === "take_away" && (
                    <span className="md:hidden text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Take-away
                    </span>
                  )}
                  {order.order_type === "hotel" && (
                    <span className="md:hidden text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                      Kamar
                    </span>
                  )}
                  {/* Badge Meja — dine_in/booking dengan nomor meja */}
                  {order.order_type !== "take_away" && order.order_type !== "hotel" && order.table_number && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-800 border border-coffee-200">
                      🪑 Meja {order.table_number}
                    </span>
                  )}
                  <span
                    className={`md:hidden text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      order.status === "pending" ? "bg-red-100 text-red-700" :
                      order.status === "preparing" ? "bg-yellow-100 text-yellow-700" :
                      order.status === "ready" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 hidden md:block">
                  {new Date(order.created_at * 1000).toLocaleString("id-ID", {
                    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                  })}
                </p>
                {/* Mobile: pelanggan + total */}
                <div className="md:hidden flex items-center justify-between mt-1">
                  <span className="text-[11px] text-gray-500 truncate">
                    {order.customer_name || (order.order_type === "take_away" ? "Take-away" : "")}
                  </span>
                  <span className="text-sm font-bold text-coffee-900 ml-2 whitespace-nowrap">
                    Rp {order.total_amount.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Pelanggan */}
              <div className="hidden md:block col-span-2 text-sm text-gray-700 truncate">
                {order.customer_name || "-"}
              </div>

              {/* Tipe */}
              <div className="hidden md:block col-span-2 text-sm text-gray-700 truncate">
                {order.order_type === "dine_in" && `Dine-in (Meja ${order.table_number})`}
                {order.order_type === "take_away" && "Take-away"}
                {order.order_type === "booking" && `Booking Meja ${order.table_number}`}
                {order.order_type === "hotel" && "Reservasi Kamar"}
              </div>

              {/* Item ringkas */}
              <div className="hidden md:block col-span-3 text-xs text-gray-500 truncate">
                {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
              </div>

              {/* Total */}
              <div className="hidden md:block col-span-1 text-sm font-bold text-coffee-900 text-right">
                Rp {order.total_amount.toLocaleString("id-ID")}
              </div>

              {/* Bayar badge */}
              <div className="hidden md:flex col-span-1 justify-center">
                <span
                  className={`text-[10px] font-bold px-2 py-1 rounded ${
                    order.is_paid ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {order.is_paid ? "✓ Lunas" : "Belum"}
                </span>
              </div>

              {/* Aksi cepat (stop propagation agar tidak buka detil dua kali) */}
              <div className="col-span-2 md:col-span-1 flex md:justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setDetailOrder(order)}
                  className="bg-coffee-100 text-coffee-700 px-3 py-1.5 rounded text-xs font-bold hover:bg-coffee-200"
                  title="Lihat detail & aksi"
                >
                  Detail
                </button>
              </div>
            </div>
          ))}

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 py-4">
              <button
                onClick={() => setPage(Math.max(1, safePage - 1))}
                disabled={safePage === 1}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-white border border-coffee-200 text-coffee-700 hover:bg-coffee-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ‹ Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-lg text-sm font-bold transition ${
                    p === safePage
                      ? "bg-coffee-700 text-white shadow"
                      : "bg-white border border-coffee-200 text-coffee-700 hover:bg-coffee-50"
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                disabled={safePage === totalPages}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-white border border-coffee-200 text-coffee-700 hover:bg-coffee-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next ›
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL DETIL — tampilan card lama */}
      {detailOrder && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setDetailOrder(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-sm max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`p-5 pb-3 border-t-4 rounded-t-xl ${
              detailOrder.status === "pending" ? "border-red-500" :
              detailOrder.status === "preparing" ? "border-yellow-500" :
              detailOrder.status === "ready" ? "border-blue-500" : "border-green-500"
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-mono font-bold text-lg text-coffee-900">
                    {detailOrder.order_number}
                  </span>
                  <p className="text-xs text-gray-500">
                    {new Date(detailOrder.created_at * 1000).toLocaleString("id-ID", {
                      day: "numeric", month: "short", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                    detailOrder.status === "pending" ? "bg-red-100 text-red-700" :
                    detailOrder.status === "preparing" ? "bg-yellow-100 text-yellow-700" :
                    detailOrder.status === "ready" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                  }`}
                >
                  {detailOrder.status}
                </span>
              </div>
            </div>

            <div className="px-5">
              <div className="bg-coffee-50 p-3 rounded-lg mb-4 text-sm">
                <p className="font-bold text-coffee-900 mb-1">
                  {detailOrder.order_type === "dine_in" && `Dine-in (Meja ${detailOrder.table_number})`}
                  {detailOrder.order_type === "take_away" && "Take-away"}
                  {detailOrder.order_type === "booking" && `Booking Meja ${detailOrder.table_number}`}
                  {detailOrder.order_type === "hotel" && "Reservasi Kamar"}
                </p>
                <p className="text-gray-600 mb-2">
                  Oleh: {detailOrder.customer_name}
                </p>
                <ul className="space-y-1 mb-3">
                  {detailOrder.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between text-coffee-800 text-xs">
                      <span>{item.quantity}x {item.name}</span>
                      <span className="text-gray-500">
                        {item.quantity > 1 && `@${item.price_at_time.toLocaleString("id-ID")}`}
                        <span className="font-medium text-coffee-900 ml-2">
                          {item.subtotal.toLocaleString("id-ID")}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-coffee-200 pt-2 flex justify-between text-xs">
                  <span className="text-gray-500">Metode:</span>
                  <span className="font-bold uppercase text-coffee-700">
                    {detailOrder.payment_method}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center pb-4">
                <span className="font-bold text-coffee-900">
                  Rp {detailOrder.total_amount.toLocaleString("id-ID")}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    detailOrder.is_paid ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {detailOrder.is_paid ? "✓ Lunas" : "Belum Bayar"}
                </span>
              </div>
            </div>

            {/* TOMBOL AKSI */}
            <div className="px-5 pb-5 flex flex-col gap-3 border-t pt-4">
              <div className="flex gap-2 w-full">
                <button
                  onClick={() => { setAddMenuOrderId(detailOrder.id); setDetailOrder(null); }}
                  className="bg-indigo-50 text-indigo-600 px-3 py-2 rounded text-sm font-bold hover:bg-indigo-100 flex-1"
                >
                  + Menu
                </button>
                <button
                  onClick={() => { setSelectedOrder(detailOrder); setDetailOrder(null); }}
                  className="bg-gray-100 text-gray-700 px-3 py-2 rounded text-sm font-bold hover:bg-gray-200 flex-1"
                >
                  Struk
                </button>
                {!detailOrder.is_paid && (
                  <button
                    onClick={() => { markAsPaid(detailOrder.id); setDetailOrder(null); }}
                    className="bg-blue-500 text-white px-3 py-2 rounded text-sm font-bold hover:bg-blue-600 flex-1"
                  >
                    Bayar
                  </button>
                )}
              </div>

              <div className="flex gap-2 w-full">
                {detailOrder.status === "pending" ? (
                  <button
                    onClick={() => { updateStatus(detailOrder.id, "preparing"); setDetailOrder(null); }}
                    className="bg-red-500 text-white w-full py-2 rounded text-sm font-bold hover:bg-red-600"
                  >
                    Proses
                  </button>
                ) : detailOrder.status === "preparing" ? (
                  <button
                    onClick={() => { updateStatus(detailOrder.id, "ready"); setDetailOrder(null); }}
                    className="bg-amber-500 text-slate-950 w-full py-2 rounded text-sm font-bold hover:bg-amber-600"
                  >
                    Pesanan Siap
                  </button>
                ) : (
                  <button
                    onClick={() => { updateStatus(detailOrder.id, "completed"); setDetailOrder(null); }}
                    className="bg-green-500 text-white w-full py-2 rounded text-sm font-bold hover:bg-green-600"
                  >
                    Selesai / Antar
                  </button>
                )}
              </div>

              <button
                onClick={() => setDetailOrder(null)}
                className="w-full py-2 rounded text-sm font-bold text-gray-500 hover:text-gray-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <PrintStruk
          order={selectedOrder}
          store={storeProfile || undefined}
          onClose={() => setSelectedOrder(null)}
        />
      )}

      {addMenuOrderId && (
        <AddOrderModal
          orderId={addMenuOrderId}
          onClose={() => setAddMenuOrderId(null)}
          onSuccess={fetchOrders}
        />
      )}

      {isNewOrderOpen && (
        <NewOrderModal
          onClose={() => setIsNewOrderOpen(false)}
          onSuccess={fetchOrders}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
