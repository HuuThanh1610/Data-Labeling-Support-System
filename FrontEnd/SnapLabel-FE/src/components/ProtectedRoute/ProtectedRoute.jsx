import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getCookie } from "../../helper/cookie";
import { getRoleFromToken } from "../../helper/jwt";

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
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!token) {
      setAllowed(false);
      setChecked(true);
      return;
    }
    const role = getRoleFromToken(token);
    const isAdmin = role === "ADMIN" || role === "ROLE_ADMIN";
    setAllowed(Boolean(isAdmin));
    setChecked(true);
  }, [token]);

  if (!token) return <Navigate to="/" replace />;
  if (!checked) return <div className="p-6 text-center text-slate-500">Checking permission...</div>;
  if (!allowed) return <Navigate to="/home" replace />;
  return children;
}

export default ProtectedRoute;
