import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import QrisCode from "../../components/QrisCode";


type MenuItem = { id: number; name: string; description?: string | null; price: number; category: string; imageUrl?: string | null };
type CartItem = MenuItem & { quantity: number };

export default function Order() {
  const navigate = useNavigate();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<"dine_in" | "take_away">(
    "dine_in",
  );
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [settings, setSettings] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [sortBy, setSortBy] = useState<"default" | "price_asc" | "price_desc" | "name">("default");

  const [availableTables, setAvailableTables] = useState<any[]>([]);

  useEffect(() => {
    const apiUrlMenu = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/menu"
      : "/api/menu";
    const apiUrlSettings = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/settings"
      : "/api/settings";
    const apiUrlTables = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/tables"
      : "/api/tables";

    fetch(apiUrlMenu)
      .then((res) => res.json())
      .then((data) => {
        if (data.data) setMenu(data.data);
      })
      .catch(() => setError("Gagal memuat menu."));
    fetch(apiUrlSettings)
      .then((res) => res.json())
      .then((data) => {
        if (data.data) setSettings(data.data);
      })
      .catch((err) => console.error(err));

       
  fetch(apiUrlTables)
    .then((res) => res.json())
    .then((data) => { if (data.data) setAvailableTables(data.data); })
    .catch((err) => console.error(err));

  }, []);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing)
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      return [...prev, { ...item, quantity: 1 }];
    });
  };
  const removeFromCart = (id: number) =>
    setCart((prev) => prev.filter((i) => i.id !== id));
  const changeQuantity = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  // === FILTER + SORT PIPELINE (tampilan menu) ===
  const categories = [
    "Semua",
    ...Array.from(new Set(menu.map((item) => item.category))),
  ];
  const q = search.trim().toLowerCase();
  const visibleMenu = menu
    .filter((item) => activeCategory === "Semua" || item.category === activeCategory)
    .filter((item) =>
      q ? (item.name + " " + (item.category || "")).toLowerCase().includes(q) : true
    );
  if (sortBy === "price_asc") visibleMenu.sort((a, b) => a.price - b.price);
  else if (sortBy === "price_desc") visibleMenu.sort((a, b) => b.price - a.price);
  else if (sortBy === "name") visibleMenu.sort((a, b) => a.name.localeCompare(b.name));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return setError("Keranjang masih kosong.");
    if (orderType === "dine_in" && !tableNumber)
      return setError("Nomor meja wajib diisi.");

    const normalizedPhone = customerPhone.replace(/\D/g, "");
    if (normalizedPhone.length < 8 || normalizedPhone.length > 15)
      return setError("Nomor WhatsApp wajib diisi dengan format yang benar.");

    setIsSubmitting(true);
    setError("");

    try {
      const apiUrl = import.meta.env.DEV
        ? "http://127.0.0.1:8788/api/orders"
        : "/api/orders";
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          tableNumber,
          customerName,
          customerPhone: normalizedPhone,
          paymentMethod,
          items: cart.map((item) => ({
            menuItemId: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal memesan");
      try {
        localStorage.setItem("warung_customer_phone", normalizedPhone);
      } catch {
        // Riwayat tetap dapat dicari melalui halaman public.
      }
      navigate(`/order/success/${result.orderNumber}`);
    } catch (err: any) {
      setError(err.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-3 gap-8 overflow-x-hidden">
      <div className="md:col-span-2 min-w-0">
        <h1 className="text-2xl md:text-3xl font-bold text-coffee-900 mb-4">Pesan Menu</h1>

        {/* Pencarian */}
        <div className="relative mb-3">
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu…"
            className="w-full pl-10 pr-4 py-2.5 border border-coffee-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-coffee-300 bg-white"
          />
        </div>

        {/* Kategori sticky + urutan */}
        <div className="sticky top-[64px] z-30 -mx-4 px-4 py-3 mb-6 bg-coffee-50/95 backdrop-blur-sm border-b border-coffee-100">
          <div className="flex items-center gap-2">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold capitalize transition-all duration-200 ${
                    activeCategory === cat
                      ? "bg-coffee-700 text-white shadow-lg ring-2 ring-coffee-300"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-coffee-500 hover:text-coffee-600"
                  }`}
                >
                  {cat.replace("-", " ")}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="shrink-0 text-xs font-bold text-coffee-700 bg-white border border-coffee-200 rounded-full px-3 py-2 focus:outline-none"
              aria-label="Urutkan menu"
            >
              <option value="default">Terbaru</option>
              <option value="price_asc">Harga ↑</option>
              <option value="price_desc">Harga ↓</option>
              <option value="name">Nama A-Z</option>
            </select>
          </div>
        </div>

        {/* Grid Menu — 2 kolom di HP */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {visibleMenu.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl shadow-sm border border-coffee-100 overflow-hidden flex flex-col group min-w-0"
            >
              <div className="h-28 md:h-36 w-full bg-coffee-50 overflow-hidden relative">
                {item.imageUrl || settings?.menu_fallback_image_url ? (
                  <img
                    src={item.imageUrl || settings?.menu_fallback_image_url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">🍽️</div>
                )}
                <span className="absolute bottom-2 right-2 bg-white/90 backdrop-blur text-coffee-800 text-xs font-bold px-2.5 py-1 rounded-full shadow">
                  Rp {item.price.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="p-3 flex flex-col min-w-0">
                <h3 className="font-bold text-coffee-900 text-sm leading-snug break-words min-w-0">
                  {item.name}
                </h3>
                <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                  {item.description || "Dibuat dengan bahan pilihan terbaik."}
                </p>
                <div className="flex justify-end mt-2">
                  {cart.find((c) => c.id === item.id) ? (
                    <div className="h-9 w-full flex items-center justify-between rounded-lg bg-coffee-50 border border-coffee-100">
                      <button
                        type="button"
                        onClick={() => changeQuantity(item.id, -1)}
                        className="w-9 h-full font-bold text-coffee-700 rounded-l-lg"
                        aria-label={`Kurangi ${item.name}`}
                      >
                        −
                      </button>
                      <span className="font-bold text-coffee-900 text-sm">
                        {cart.find((c) => c.id === item.id)?.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item.id, 1)}
                        className="w-9 h-full font-bold text-coffee-700 rounded-r-lg"
                        aria-label={`Tambah ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(item)}
                      className="bg-coffee-100 text-coffee-700 w-9 h-9 rounded-full font-bold text-lg hover:bg-coffee-500 hover:text-white transition"
                      aria-label={`Tambah ${item.name}`}
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {visibleMenu.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            {menu.length === 0
              ? "Menu belum tersedia."
              : "Tidak ada menu yang cocok dengan pencarian/filter."}
          </div>
        )}
      </div>

      <div
        id="keranjang"
        className="bg-white p-6 rounded-xl shadow-lg border border-coffee-100 h-fit md:sticky md:top-24 min-w-0"
      >
        <h2 className="text-xl font-bold text-coffee-900 mb-4 border-b pb-2">
          Keranjang
        </h2>

        {cart.length === 0 ? (
          <p className="text-gray-400 text-sm mb-4">
            Belum ada item yang dipilih.
          </p>
        ) : (
          <div className="space-y-4 mb-6">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex justify-between items-center text-sm gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-coffee-900 truncate">
                    {item.name}
                  </p>
                  <p className="text-gray-500">
                    {item.quantity} x Rp {item.price.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="h-8 flex items-center justify-between rounded-lg border border-coffee-200">
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, -1)}
                      className="w-8 h-full font-bold text-coffee-700"
                      aria-label={`Kurangi ${item.name}`}
                    >
                      −
                    </button>
                    <span className="font-bold text-coffee-900 w-5 text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, 1)}
                      className="w-8 h-full font-bold text-coffee-700"
                      aria-label={`Tambah ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 font-bold px-1"
                    aria-label={`Hapus ${item.name}`}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
            <div className="border-t pt-2 flex justify-between font-bold text-coffee-900">
              <span>Total</span>
              <span>Rp {totalAmount.toLocaleString("id-ID")}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-coffee-900 mb-1">
              Tipe Pesanan
            </label>
            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as any)}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm"
            >
              <option value="dine_in">Makan di Tempat (Dine-in)</option>
              <option value="take_away">Bungkus (Take-away)</option>
            </select>
          </div>

          {orderType === "dine_in" && (
            <div>
              <label className="block text-sm font-medium text-coffee-900 mb-1">
                Pilih Meja
              </label>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm"
                required
              >
                <option value="">-- Pilih Meja yang Tersedia --</option>
                {availableTables.map((table) => (
                  <option
                    key={table.id}
                    value={table.table_number}
                    disabled={table.status !== "available"}
                  >
                    Meja {table.table_number}
                    {table.status !== "available" ? " (Tidak Tersedia)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-coffee-900 mb-1">
              Nama Anda
            </label>
            <input
              type="text"
              placeholder="Opsional"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-coffee-900 mb-1">
              Nomor WhatsApp (Wajib)
            </label>
            <input
              type="tel"
              required
              inputMode="tel"
              placeholder="Contoh: 081234567890"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-coffee-900 mb-2">
              Metode Pembayaran
            </label>
            <div className="space-y-2 text-sm">
              {[
                { id: "cash", label: "Tunai (Bayar di Kasir)" },
                { id: "transfer", label: "Transfer Bank" },
                { id: "ewallet", label: "E-Wallet (GoPay/OVO/Dana)" },
                { id: "qris", label: "QRIS (Scan)" },
              ].map((method) => (
                <label
                  key={method.id}
                  className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method.id}
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                  />
                  <span>{method.label}</span>
                </label>
              ))}
            </div>
          </div>

          {paymentMethod !== "cash" && settings && (
            <div className="bg-coffee-50 p-4 rounded-lg border border-coffee-200 mt-2">
              <p className="font-bold text-coffee-900 mb-2 text-sm">
                Silakan Bayar Ke:
              </p>
              {paymentMethod === "transfer" && (
                <div className="text-sm">
                  <p>
                    Bank: <strong>{settings.bank_name || "-"}</strong>
                  </p>
                  <p>
                    No. Rek: <strong>{settings.bank_account || "-"}</strong>
                  </p>
                  <p>A/N: {settings.bank_owner || "-"}</p>
                </div>
              )}
              {paymentMethod === "ewallet" && (
                <div className="text-sm">
                  <p>
                    E-Wallet: <strong>{settings.ewallet_name || "-"}</strong>
                  </p>
                  <p>
                    No. HP: <strong>{settings.ewallet_number || "-"}</strong>
                  </p>
                </div>
              )}
              {paymentMethod === "qris" && (
                <div className="text-center mt-2">
                  {settings?.qris_url || settings?.qris_payload ? (
                    <div className="bg-white p-3 border rounded-lg inline-block">
                      <QrisCode
                        url={settings?.qris_url}
                        payload={settings?.qris_payload}
                        amount={totalAmount}
                        size={160}
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Scan — nominal Rp {totalAmount.toLocaleString("id-ID")} otomatis terisi di aplikasi pembayaran
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-700">
                      QRIS belum diatur.
                    </p>
                  )}
                </div>
              )}
              <p className="text-red-600 font-bold mt-3 text-xs">
                *Sistem akan menambahkan 3 angka unik pada total akhir untuk
                mempermudah verifikasi.
              </p>
            </div>
          )}

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting || cart.length === 0}
            className="w-full bg-coffee-500 text-white py-3 rounded-lg font-bold hover:bg-coffee-700 transition disabled:opacity-50"
          >
            {isSubmitting ? "Memproses..." : "Buat Pesanan"}
          </button>
        </form>
      </div>

      {/* Floating cart bar — mobile */}
      {cart.length > 0 && (
        <button
          type="button"
          onClick={() =>
            document
              .getElementById("keranjang")
              ?.scrollIntoView({ behavior: "smooth", block: "center" })
          }
          className="md:hidden fixed bottom-4 left-4 right-4 z-40 bg-coffee-900 text-white p-3.5 rounded-xl shadow-2xl flex items-center gap-3 active:scale-[0.98] transition"
        >
          <span className="relative">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13a2 2 0 100 4 2 2 0 000-4zm10 0a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
            <span className="absolute -top-2 -right-2 bg-coffee-500 text-white text-[10px] font-bold w-4.5 h-4.5 min-w-[18px] min-h-[18px] rounded-full flex items-center justify-center px-1">
              {cartCount}
            </span>
          </span>
          <span className="flex-1 text-left text-sm font-semibold">
            {cartCount} item • Rp {totalAmount.toLocaleString("id-ID")}
          </span>
          <span className="text-sm font-bold text-coffee-200">Lihat →</span>
        </button>
      )}
    </div>
  );
}
