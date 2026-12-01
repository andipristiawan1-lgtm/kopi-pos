// language: TSX, file: src/pages/admin/PrinterSettings.tsx
// Setting Printer — mode cetak (Cleanter/Browser) & ukuran kertas thermal,
// disimpan per perangkat (localStorage) karena printer melekat pada device, bukan pada warung.
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  getPrintMode,
  getPrintPaper,
  savePrintSettings,
  type PrintMode,
  type PrintPaper,
} from "../pos/printerSettings";

export default function PrinterSettings() {
  const [mode, setMode] = useState<PrintMode>("cleanter");
  const [paper, setPaper] = useState<PrintPaper>("80");
  const [saved, setSaved] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Muat setting tersimpan + deteksi perangkat
  useEffect(() => {
    setMode(getPrintMode());
    setPaper(getPrintPaper());
    setIsMobile(/Android|iPhone|iPad/i.test(navigator.userAgent));
  }, []);

  const handleSave = () => {
    savePrintSettings(mode, paper);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-coffee-900">Setting Printer</h1>
          <p className="text-gray-500 text-sm mt-1">
            Atur jalur & ukuran kertas untuk cetak struk di perangkat ini.
          </p>
        </div>
        <Link
          to="/admin/pos"
          className="bg-coffee-100 text-coffee-700 px-4 py-2 rounded-lg font-bold hover:bg-coffee-200 transition text-sm"
        >
          ← Kembali ke POS
        </Link>
      </div>

      {/* Peringatan khusus HP/Android */}
      {isMobile && mode !== "cleanter" && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border-2 border-red-300 text-sm text-red-800">
          <p className="font-bold">⚠️ Perangkat Mobile terdeteksi</p>
          <p className="mt-1">
            Mencetak dari HP/Android <b>wajib</b> menggunakan mode{" "}
            <b>Cleanter</b> (printer bluetooth). Mode Browser hanya untuk
            perangkat desktop/laptop dengan printer thermal USB.
          </p>
        </div>
      )}

      {/* Form */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-coffee-100 space-y-6">
        {/* Mode Cetak */}
        <div>
          <h3 className="text-sm font-bold text-gray-700 uppercase mb-3">
            Jalur Cetak
          </h3>
          <div className="grid gap-3">
            <label
              className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                mode === "cleanter"
                  ? "border-coffee-500 bg-coffee-50"
                  : "border-gray-200 hover:border-coffee-300"
              }`}
            >
              <input
                type="radio"
                name="print_mode"
                value="cleanter"
                checked={mode === "cleanter"}
                onChange={() => setMode("cleanter")}
                className="mt-1 accent-coffee-700"
              />
              <div>
                <p className="font-bold text-gray-900">
                  Cleanter (Bluetooth)
                  {isMobile && (
                    <span className="ml-2 text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded uppercase">
                      Untuk HP/Android
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Kirim struk ke printer thermal bluetooth via aplikasi
                  Cleanter. Wajib untuk cetak dari HP/Android.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                mode === "browser"
                  ? "border-coffee-500 bg-coffee-50"
                  : "border-gray-200 hover:border-coffee-300"
              }`}
            >
              <input
                type="radio"
                name="print_mode"
                value="browser"
                checked={mode === "browser"}
                onChange={() => setMode("browser")}
                className="mt-1 accent-coffee-700"
              />
              <div>
                <p className="font-bold text-gray-900">
                  Browser (Dialog Print)
                  {!isMobile && (
                    <span className="ml-2 text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded uppercase">
                      Untuk PC/Laptop
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Cetak via dialog print browser (Chrome/Edge). Cocok untuk
                  printer thermal USB yang terpasang di komputer.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Ukuran Kertas */}
        <div>
          <h3 className="text-sm font-bold text-gray-700 uppercase mb-3">
            Ukuran Kertas Thermal
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                paper === "58"
                  ? "border-coffee-500 bg-coffee-50"
                  : "border-gray-200 hover:border-coffee-300"
              }`}
            >
              <input
                type="radio"
                name="print_paper"
                value="58"
                checked={paper === "58"}
                onChange={() => setPaper("58")}
                className="accent-coffee-700"
              />
              <div>
                <p className="font-bold text-gray-900">58 mm</p>
                <p className="text-xs text-gray-500">
                  Printer mini (lebar struk ~48mm)
                </p>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                paper === "80"
                  ? "border-coffee-500 bg-coffee-50"
                  : "border-gray-200 hover:border-coffee-300"
              }`}
            >
              <input
                type="radio"
                name="print_paper"
                value="80"
                checked={paper === "80"}
                onChange={() => setPaper("80")}
                className="accent-coffee-700"
              />
              <div>
                <p className="font-bold text-gray-900">80 mm</p>
                <p className="text-xs text-gray-500">
                  Printer standar kasir/POS
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Tombol Simpan */}
        <div className="pt-2 border-t flex items-center gap-3">
          <button
            onClick={handleSave}
            className="bg-coffee-700 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-coffee-800 transition"
          >
            Simpan Setting
          </button>
          {saved && (
            <span className="text-sm font-bold text-green-700">
              ✓ Setting tersimpan untuk perangkat ini
            </span>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
        <p className="font-bold mb-1">ℹ️ Cara kerja setting ini</p>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li>
            Setting disimpan <b>per perangkat</b> (browser ini), bukan per akun
            — setiap kasir/HP yang dipakai mencetak perlu diatur sekali.
          </li>
          <li>
            Saat mencetak struk dari POS/Riwayat, sistem otomatis memakai jalur
            & ukuran kertas yang dipilih di sini.
          </li>
          <li>
            Mode <b>Cleanter</b>: struk tercetak langsung tanpa dialog (butuh
            aplikasi Cleanter terpasang & printer bluetooth terhubung).
          </li>
          <li>
            Mode <b>Browser</b>: dialog print muncul, pilih printer thermal,
            ukuran kertas mengikuti setting di atas.
          </li>
        </ul>
      </div>
    </div>
  );
}
