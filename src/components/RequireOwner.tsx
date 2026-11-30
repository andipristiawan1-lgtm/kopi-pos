import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

export default function RequireOwner({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = import.meta.env.DEV
      ? "http://127.0.0.1:8788/api/auth/me"
      : "/api/auth/me";
    fetch(apiUrl)
      .then((res) => res.json())
      .then((data) => {
        if (data.user && data.user.role) {
          setRole(data.user.role);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-10 text-center">Memeriksa akses...</div>;
  
  // Jika bukan owner, tendang ke POS
  if (role !== "owner") {
    return <Navigate to="/admin/pos" replace />;
  }

  return <>{children}</>;
}