import { useState } from "react";
import {
  Coffee,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const apiUrl = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/auth/login"
      : "/api/auth/login";

    try {
      setIsSubmitting(true);
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Login gagal");

      // Redirect ke POS setelah login sukses
      window.location.href = "/pos";
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-stone-950 font-sans antialiased selection:bg-amber-500/30 selection:text-amber-200">
      {/* Animasi & Font Google (Plus Jakarta Sans) */}
      <style>{`
        @import url('https://googleapis.com');
        
        .font-cafeteria {
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-15px) scale(1.03); }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        .animate-fade-up {
          animation: fadeUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .animate-float {
          animation: floatSlow 8s ease-in-out infinite;
        }

        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>

      {/* Background Kafetaria dengan Efek Gelap & Hangat */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105 transition-transform duration-1000"
        style={{
          backgroundImage: `url('https://plus.unsplash.com/premium_photo-1677607237201-64668c2266ab?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-stone-950/90 via-stone-900/80 to-amber-950/85 backdrop-blur-[2px]" />

      {/* Dekorasi Cahaya Ambient (Floating Glow) */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-amber-600/20 rounded-full blur-3xl animate-float pointer-events-none" />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 bg-orange-900/25 rounded-full blur-3xl animate-float pointer-events-none"
        style={{ animationDelay: "3s" }}
      />

      {/* Kartu Login Utama (Glassmorphism Elegan) */}
      <div className="font-cafeteria relative z-10 w-full max-w-md animate-fade-up">
        <div className="bg-stone-900/65 backdrop-blur-xl border border-stone-700/50 rounded-3xl p-8 sm:p-10 shadow-2xl shadow-black/50">
          {/* Header & Ikon Kopi */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-600/20 to-amber-400/10 border border-amber-500/30 flex items-center justify-center mb-4 shadow-inner group transition-transform duration-500 hover:scale-105">
              <Coffee
                className="w-7 h-7 text-amber-400 transition-transform duration-500 group-hover:rotate-12"
                strokeWidth={1.3}
              />
            </div>
            <h1 className="text-2xl font-light tracking-wide text-stone-100">
              Long <span className="font-medium text-amber-400">Chance</span>
            </h1>
            <p className="text-xs font-light tracking-wider text-stone-400 mt-1.5 uppercase">
              Eatery
            </p>
          </div>

          {/* Pesan Error dengan Animasi Shake */}
          {error && (
            <div className="animate-shake flex items-center gap-2.5 text-red-300 text-xs font-normal mb-6 bg-red-950/60 border border-red-500/30 px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {/* Form Login */}
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Input Email */}
            <div className="space-y-1.5">
              <label className="block text-xs font-light tracking-wide text-stone-300 ml-1">
                Alamat Email
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail
                    className="w-4 h-4 text-stone-400 group-focus-within:text-amber-400 transition-colors duration-300"
                    strokeWidth={1.4}
                  />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kasir@kafetaria.com"
                  className="w-full bg-stone-950/50 border border-stone-700/70 text-stone-100 placeholder-stone-500 text-sm font-light rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 transition-all duration-300"
                  required
                />
              </div>
            </div>

            {/* Input Password dengan Toggle Lihat Sandi */}
            <div className="space-y-1.5">
              <label className="block text-xs font-light tracking-wide text-stone-300 ml-1">
                Kata Sandi
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock
                    className="w-4 h-4 text-stone-400 group-focus-within:text-amber-400 transition-colors duration-300"
                    strokeWidth={1.4}
                  />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-stone-950/50 border border-stone-700/70 text-stone-100 placeholder-stone-500 text-sm font-light rounded-xl pl-10 pr-11 py-3 focus:outline-none focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 transition-all duration-300"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-200 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.4} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.4} />
                  )}
                </button>
              </div>
            </div>

            {/* Tombol Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 relative group overflow-hidden bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 py-3.5 rounded-xl font-medium text-sm tracking-wide shadow-lg shadow-amber-900/30 transition-all duration-300 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.8} />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Kasir</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.8}
                  />
                </>
              )}
            </button>
          </form>

          {/* Footer Kecil */}
          <div className="mt-8 pt-5 border-t border-stone-800/80 text-center">
            <p className="text-[11px] font-light text-stone-500">
              Pastikan shift kasir Anda sudah terjadwal sebelum masuk.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
