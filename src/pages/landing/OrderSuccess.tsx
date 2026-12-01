import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import QrisCode from "../../components/QrisCode";

export default function OrderSuccess() {
  const { orderNumber } = useParams();
  const [orderData, setOrderData] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [waNumber, setWaNumber] = useState("");
  const [copiedText, setCopiedText] = useState("");

  useEffect(() => {
    if (!orderNumber) return;

    try {
      const stored = JSON.parse(
        localStorage.getItem("warung_order_history") || "[]",
      );
      const nextHistory = [orderNumber, ...(Array.isArray(stored) ? stored : [])]
        .filter((value, index, values) => values.indexOf(value) === index)
        .slice(0, 20);
      localStorage.setItem("warung_order_history", JSON.stringify(nextHistory));
    } catch {
      localStorage.setItem("warung_order_history", JSON.stringify([orderNumber]));
    }

    const apiUrl = import.meta.env.DEV
      ? `http://127.0.0.1:8788/api/orders/${orderNumber}`
      : `/api/orders/${orderNumber}`;
    const fetchOrder = () => {
      fetch(apiUrl)
        .then((res) => {
          if (!res.ok) throw new Error("Pesanan tidak ditemukan");
          return res.json();
        })
        .then((data) => {
          if (data.data) setOrderData(data.data);
        })
        .catch((err) => console.error(err));
    };

    fetchOrder();
    const interval = window.setInterval(fetchOrder, 5000);

    return () => clearInterval(interval);
  }, [orderNumber]);

  useEffect(() => {
    const settingsUrl = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/settings"
      : "/api/settings";
    fetch(settingsUrl)
      .then((res) => res.json())
      .then((data) => {
        if (data.data) {
          setSettings(data.data);
          if (data.data.wa_admin) setWaNumber(data.data.wa_admin);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(type);
      setTimeout(() => setCopiedText(""), 2000);
    });
  };

  const sendToWhatsApp = () => {
    if (!waNumber) return alert("Nomor WA Admin belum diatur.");
    let message = `*PESANAN BARU - ${(settings?.store_name || "Warung Kopi").toUpperCase()}*\n\nNo. Pesanan: *${orderNumber}*\n`;
    if (orderData) {
      message += `Nama: ${orderData.customer_name}\nTipe: ${
        orderData.order_type === "dine_in"
          ? `Dine-in (Meja ${orderData.table_number})`
          : "Take-away"
      }\nMetode Bayar: ${orderData.payment_method.toUpperCase()}\n\n`;
      message += `*Rincian Pesanan:*\n`;
      orderData.items.forEach((item: any) => {
        message += `- ${item.quantity}x ${item.name}\n`;
      });
      message += `\n*Total: Rp ${orderData.total_amount.toLocaleString("id-ID")}*\n`;
      if (orderData.payment_method !== "cash" && orderData.unique_code > 0) {
        message += `_(Termasuk kode unik: ${orderData.unique_code})_\n`;
      }
    } else {
      message += `\n(Mohon cek dashboard kasir untuk rincian lengkap)\n`;
    }
    message += `\nMohon konfirmasi pesanan saya. Terima kasih!`;
    window.open(
      `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  if (!orderData) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        Memuat rincian pesanan...
      </div>
    );
  }

  const store = settings || {
    bank_name: "Memuat...",
    bank_account: "-",
    bank_owner: "-",
    ewallet_name: "Memuat...",
    ewallet_number: "-",
    qris_url: "",
  };
  const totalTagihan = orderData.total_amount;
  const statusLabels: Record<string, string> = {
    pending: "Menunggu Diproses",
    preparing: "Sedang Dibuat",
    ready: "Siap Diantar / Diambil",
    completed: "Pesanan Selesai",
    cancelled: "Pesanan Dibatalkan",
  };
  const statusHints: Record<string, string> = {
    pending: "Pesanan tercatat, menunggu diproses dapur.",
    preparing: "Pesanan sedang dibuat oleh dapur.",
    ready: "Pesanan siap, akan segera diantar / dapat diambil.",
    completed: "Pesanan selesai. Terima kasih!",
    cancelled: "Pesanan dibatalkan. Hubungi kasir bila ada kekeliruan.",
  };
  const statusLabel = statusLabels[orderData.status] || orderData.status;

  const paymentLabel = orderData.is_paid
    ? "Pembayaran Lunas"
    : orderData.payment_method === "cash"
      ? "Belum Dibayar - Bayar di Kasir"
      : "Menunggu Pembayaran";

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 py-12 bg-coffee-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden ring-1 ring-coffee-100">
        {/* Header Status */}
        <div className="bg-coffee-900 p-6 text-center text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-coffee-700/60 via-coffee-800/30 to-transparent" />
          <div className="relative">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg overflow-hidden">
              {settings?.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.store_name || "Logo"}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              ) : null}
              <svg
                className={`w-9 h-9 ${settings?.logo_url ? "hidden" : ""}`}
                fill="none"
                stroke="#4e342e"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold mb-1 text-white drop-shadow">
              Pesanan Berhasil!
            </h1>
            <p className="text-coffee-100 text-sm font-semibold tracking-wide">
              Terima kasih, pesanan Anda telah kami terima.
            </p>
          </div>
        </div>

        <div className="p-6">
          {/* Nomor Pesanan */}
          <div className="bg-coffee-50 rounded-xl p-4 text-center mb-5 border border-coffee-100">
            <p className="text-xs text-coffee-500 mb-1">Nomor Pesanan</p>
            <p className="text-xl font-mono font-bold text-coffee-900 tracking-wider">
              {orderNumber}
            </p>
          </div>

          {/* RINCIAN PESANAN */}
          <div className="rounded-xl border border-coffee-100 overflow-hidden mb-5">
            <div className="bg-coffee-50 px-4 py-2.5 border-b border-coffee-100">
              <p className="text-xs font-bold text-coffee-700 uppercase tracking-wide">
                Rincian Pesanan
              </p>
            </div>
            <div className="bg-white divide-y divide-coffee-50">
              {(orderData.items || []).map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between gap-3 px-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-coffee-900 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      {item.quantity} × Rp {(item.price_at_time || 0).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <p className="font-bold text-coffee-900 whitespace-nowrap">
                    Rp {(item.subtotal || 0).toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
              {orderData.unique_code > 0 && (
                <div className="flex justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-coffee-900">Kode Unik Verifikasi</p>
                    <p className="text-xs text-gray-500">Bayar persis sesuai total di bawah</p>
                  </div>
                  <p className="font-bold text-coffee-700 whitespace-nowrap">
                    Rp {orderData.unique_code.toLocaleString("id-ID")}
                  </p>
                </div>
              )}
              <div className="flex justify-between items-center bg-coffee-50 px-4 py-3">
                <p className="font-bold text-coffee-800">Total Tagihan</p>
                <div className="flex items-center gap-2">
                  <p className="text-lg font-extrabold text-coffee-900">
                    Rp {totalTagihan.toLocaleString("id-ID")}
                  </p>
                  <button
                    onClick={() => handleCopy(totalTagihan.toString(), "nominal")}
                    className="bg-white text-coffee-700 text-xs px-2.5 py-1 rounded-md border border-coffee-200 font-bold hover:bg-coffee-100 transition"
                  >
                    {copiedText === "nominal" ? "✓" : "Copy"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* CARA PEMBAYARAN */}
          {orderData.payment_method !== "cash" ? (
            <div className="rounded-xl border border-coffee-200 overflow-hidden mb-5">
              <div className="bg-coffee-100/60 px-4 py-3 border-b border-coffee-200">
                <p className="text-xs font-bold text-coffee-600 uppercase tracking-wide">
                  Pembayaran via{" "}
                  {orderData.payment_method === "transfer"
                    ? "Transfer Bank"
                    : orderData.payment_method === "ewallet"
                      ? "E-Wallet"
                      : "QRIS"}
                </p>
                <p className="text-[11px] text-coffee-500 mt-0.5">
                  Transfer/scan Rp {totalTagihan.toLocaleString("id-ID")} ke tujuan di bawah
                </p>
              </div>

              <div className="bg-white p-4">
                {orderData.payment_method === "transfer" && (
                  <div className="flex justify-between items-center bg-coffee-50 p-3 rounded-lg border border-coffee-100">
                    <div>
                      <p className="text-sm text-coffee-500">{store.bank_name}</p>
                      <p className="text-base font-bold text-coffee-900 font-mono">
                        {store.bank_account}
                      </p>
                      <p className="text-xs text-coffee-500">
                        A/N {store.bank_owner}
                      </p>
                    </div>
                    <button
                      onClick={() => handleCopy(store.bank_account, "rekening")}
                      className="bg-white text-coffee-700 text-xs px-3 py-1.5 rounded-md border border-coffee-200 font-bold hover:bg-coffee-100 transition"
                    >
                      {copiedText === "rekening" ? "✓ Tersalin" : "Copy"}
                    </button>
                  </div>
                )}

                {orderData.payment_method === "ewallet" && (
                  <div className="flex justify-between items-center bg-coffee-50 p-3 rounded-lg border border-coffee-100">
                    <div>
                      <p className="text-sm text-coffee-500">
                        {store.ewallet_name}
                      </p>
                      <p className="text-base font-bold text-coffee-900 font-mono">
                        {store.ewallet_number}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        handleCopy(store.ewallet_number, "ewallet")
                      }
                      className="bg-white text-coffee-700 text-xs px-3 py-1.5 rounded-md border border-coffee-200 font-bold hover:bg-coffee-100 transition"
                    >
                      {copiedText === "ewallet" ? "✓ Tersalin" : "Copy"}
                    </button>
                  </div>
                )}

                {orderData.payment_method === "qris" && (store.qris_url || store.qris_payload) && (
                  <div className="text-center bg-coffee-50 p-4 rounded-lg border border-coffee-100">
                    <QrisCode
                      url={store.qris_url}
                      payload={store.qris_payload}
                      amount={totalTagihan}
                      size={168}
                    />
                    <p className="text-xs text-coffee-600 mt-2 font-medium">
                      Scan — nominal Rp {totalTagihan.toLocaleString("id-ID")} otomatis terisi
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-coffee-50 border border-coffee-100 rounded-xl p-4 mb-5 text-center">
              <p className="text-sm text-coffee-600 font-medium">Pembayaran Tunai</p>
              <p className="text-xl font-bold text-coffee-900 mt-1">
                Rp {totalTagihan.toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-coffee-500 mt-2">
                Silakan bayar langsung di kasir.
              </p>
            </div>
          )}

          {/* Status Live */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            <div className={`rounded-xl border p-3 ${orderData.is_paid ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
              <p className={`text-xs font-medium ${orderData.is_paid ? "text-green-700" : "text-amber-700"}`}>
                Status Pembayaran
              </p>
              <p className="text-sm font-bold mt-1 flex items-center gap-2">
                {!orderData.is_paid && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                )}
                <span className={orderData.is_paid ? "text-green-900" : "text-amber-900"}>
                  {paymentLabel}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-coffee-200 bg-coffee-50 p-3">
              <p className="text-xs text-coffee-600 font-medium">Status Pesanan</p>
              <p className="text-sm font-bold text-coffee-900 mt-1">{statusLabel}</p>
              <p className="text-xs text-coffee-500 mt-0.5">
                {statusHints[orderData.status]}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={sendToWhatsApp}
              className="w-full bg-coffee-700 text-white py-3 rounded-xl font-bold hover:bg-coffee-900 transition flex justify-center items-center gap-2 shadow-md"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.347-.347.52-.52.174-.174.232-.298.347-.497.116-.198.058-.371-.025-.52-.083-.148-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                <path d="M20.52 3.449C12.831-4.234-.316 1.407.076 12.34L.06 23.94l11.717-.02c10.925.386 16.65-12.758 8.743-20.471zm-8.563 18.41l-9.4.018.013-9.398C2.932 4.512 13.464-.423 19.444 5.558c5.978 5.982 1.013 16.474-7.487 16.301z" />
              </svg>
              Konfirmasi ke WhatsApp Admin
            </button>
            <Link
              to="/menu"
              className="block w-full text-center border border-coffee-200 text-coffee-700 hover:bg-coffee-50 font-bold text-sm py-3 rounded-xl transition"
            >
              Pesan Lagi
            </Link>
            <Link
              to="/order/history"
              className="block w-full text-center text-coffee-500 hover:text-coffee-900 text-sm font-medium py-2"
            >
              Lihat Riwayat Pesanan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
