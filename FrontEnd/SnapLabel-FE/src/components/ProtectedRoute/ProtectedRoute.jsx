import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { getCookie } from "../../helper/cookie";
import { useDispatch, useSelector } from "react-redux";
import {
  logoutRequest,
  restoreTokenRequest,
} from "../../feature/auth/authSlice";
import { toast } from "react-toastify";

function ProtectedRoute({ children, allowedRoles = [] }) {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);
  const cookieToken = getCookie("token");

  useEffect(() => {
    // Restore token từ cookie vào Redux khi component mount
    if (cookieToken && !token) {
      dispatch(restoreTokenRequest());
    }
  }, [cookieToken, token, dispatch]);

  if (!cookieToken) {
    return <Navigate to="/" replace />;
  }

  // Kiểm tra role nếu đã có user
  if (user && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    dispatch(logoutRequest());
    toast.error(
      "You do not have permission to access this page. Please login with an appropriate account!!!",
    );
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
