import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getCookie } from "../../helper/cookie";
import { fetchProfile } from "../../feature/auth/authAPI";

/**
 * ProtectedRoute: chặn nếu chưa đăng nhập.
 * AdminRoute: chặn thêm yêu cầu ROLE_ADMIN.
 */
export function ProtectedRoute({ children }) {
  const token = getCookie("token");
  if (!token) return <Navigate to="/" replace />;
  return children;
}

export function AdminRoute({ children }) {
  const token = getCookie("token");
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setAllowed(false);
        setLoading(false);
        return;
      }
      try {
        const profile = await fetchProfile();
        const roles =
          profile?.authorities?.map((a) => a?.authority) ??
          profile?.roles ??
          [];
        setAllowed(roles.includes("ROLE_ADMIN"));
      } catch (e) {
        setAllowed(false);
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [token]);

  if (!token) return <Navigate to="/" replace />;
  if (loading) return <div className="p-6 text-center text-slate-500">Checking permission...</div>;
  if (!allowed) return <Navigate to="/home" replace />;
  return children;
}

export default ProtectedRoute;
