import React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logoutRequest } from "../feature/auth/authSlice";

const navItems = [
  { to: "/reviewer/queue", label: "Review Queue" },
];

function LayoutReviewer() {
  const dispatch = useDispatch();
  const location = useLocation();
  const isReviewDetailPage = location.pathname.startsWith("/reviewer/review");
  const containerClass = isReviewDetailPage ? "max-w-[95vw]" : "max-w-6xl";
  const mainClass = `${containerClass} mx-auto p-4 w-full ${
    isReviewDetailPage ? "flex-1 min-h-0 flex flex-col overflow-hidden" : "flex-1"
  }`;

  const handleLogout = (e) => {
    e.preventDefault();
    dispatch(logoutRequest());
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-100 shadow-sm">
        <div className={`${containerClass} mx-auto px-4 py-4 flex items-center justify-between`}>
          <div className="text-lg font-semibold text-violet-600">
            SnapLabel Reviewer
          </div>
          <nav className="flex items-center gap-3 text-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg font-medium transition ${
                    isActive
                      ? "text-violet-700 bg-violet-50"
                      : "text-slate-600 hover:text-violet-700 hover:bg-slate-100"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={handleLogout}
            className="text-sm font-semibold text-slate-600 hover:text-rose-600"
          >
            Logout
          </button>
        </div>
      </header>
      <main className={mainClass}>
        <Outlet />
      </main>
    </div>
  );
}

export default LayoutReviewer;
