// language: TSX, file: src/pages/admin/AttendanceScan.tsx
// *kamera belakang default, hasil scan tampil besar + fallback input manual*
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

const API = (path: string) =>
  import.meta.env.DEV ? `http://127.0.0.1:8788${path}` : path;

type ScanResult = {
  success: boolean;
  mode: "checkin" | "checkout" | "cooldown" | "done" | "error";
  user?: string;
  time?: string;
  status?: string;
  error?: string;
};

export default function AttendanceScan() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastTokenRef = useRef<{ token: string; at: number }>({ token: "", at: 0 });
  const [result, setResult] = useState<ScanResult | null>(null);
  const [manualToken, setManualToken] = useState("");
  const [cameraError, setCameraError] = useState("");

  const submitToken = async (token: string) => {
    // Anti-echo: QR yang sama dalam 5 detik diabaikan
    const last = lastTokenRef.current;
    if (last.token === token && Date.now() - last.at < 5000) return;
    lastTokenRef.current = { token, at: Date.now() };

    try {
      const res = await fetch(API("/api/attendance/scan"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data: ScanResult = await res.json();
      setResult(data);
      setTimeout(() => setResult(null), 6000);
    } catch {
      setResult({ success: false, mode: "error", error: "Gangguan jaringan" });
    }
  };

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decoded) => submitToken(decoded.trim()),
        () => {} // frame tanpa QR — diam saja
      )
      .catch(() =>
        setCameraError("Kamera tidak dapat diakses. Gunakan input manual di bawah, atau buka di perangkat dengan HTTPS."),
      );

    return () => {
      scanner.stop().then(() => scanner.clear()).catch(() => {});
    };
  }, []);

  const modeLabel: Record<string, { text: string; cls: string }> = {
    checkin: { text: "CHECK-IN BERHASIL", cls: "bg-green-50 text-green-700 border-green-300" },
    checkout: { text: "CHECK-OUT BERHASIL", cls: "bg-blue-50 text-blue-700 border-blue-300" },
    terlambat: { text: "TERLAMBAT", cls: "bg-amber-50 text-amber-700 border-amber-300" },
    cooldown: { text: "TUNGGU SEBENTAR", cls: "bg-amber-50 text-amber-700 border-amber-300" },
    done: { text: "SUDAH LENGKAP", cls: "bg-gray-50 text-gray-600 border-gray-300" },
    error: { text: "ERROR", cls: "bg-red-50 text-red-700 border-red-300" },
  };

  const view = result
    ? result.mode === "checkin"
      ? modeLabel[result.status === "terlambat" ? "terlambat" : "checkin"]
      : modeLabel[result.mode] || modeLabel.error
    : null;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <Link to="/admin/absensi" className="text-coffee-600 hover:underline text-sm mb-6 block">
        ← Kembali ke Absensi
      </Link>

      <h1 className="text-2xl font-bold text-coffee-900 mb-6 text-center">Scan Kartu Karyawan</h1>

      {result && view && (
        <div className={`border-2 rounded-2xl p-6 mb-6 text-center transition-all ${view.cls}`}>
          <p className="text-xs font-bold tracking-widest">{view.text}</p>
          {result.user && <p className="text-2xl font-extrabold mt-2">{result.user}</p>}
          {result.time && <p className="text-sm mt-1">Jam {result.time} WIB</p>}
          {result.error && <p className="text-sm mt-2">{result.error}</p>}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-lg border border-coffee-100 overflow-hidden">
        <div id="qr-reader" className="w-full [&_video]:w-full" />
        {cameraError && <p className="p-4 text-sm text-amber-700 bg-amber-50">{cameraError}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualToken.trim()) submitToken(manualToken.trim());
          setManualToken("");
        }}
        className="mt-4 flex gap-2"
      >
        <input
          type="text"
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          placeholder="Input token manual jika kamera bermasalah"
          className="flex-1 border p-3 rounded-xl text-sm"
        />
        <button type="submit" className="bg-coffee-700 text-white px-5 rounded-xl text-sm font-bold hover:bg-coffee-900">
          Kirim
        </button>
      </form>

      <p className="text-xs text-gray-400 text-center mt-4">
        Scan 1× = masuk · Scan 2× = pulang · Jeda minimal 1 menit
      </p>
    </div>
  );
}
