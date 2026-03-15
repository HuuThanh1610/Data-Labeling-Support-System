import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logoutRequest } from "../feature/auth/authSlice";

const navItems = [
  { to: "/reviewer/queue", label: "Review Queue", end: true },
  { to: "/reviewer/history", label: "History", end: true },
  { to: "/reviewer/re-review", label: "Re-review", end: true },
];

const MOCK_NOTIFICATIONS = [
  {
    id: "n-1",
    title: "Re-review page is ready",
    detail: "UI is available now. API integration will be added later.",
    time: "2m ago",
    unread: true,
  },
  {
    id: "n-2",
    title: "History page added",
    detail: "You can now track completed and overdue tasks in one place.",
    time: "10m ago",
    unread: false,
  },
];

function LayoutReviewer() {
  const dispatch = useDispatch();
  const location = useLocation();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const notificationRef = useRef(null);
  const isReviewDetailPage = location.pathname.startsWith("/reviewer/review");
  const containerClass = isReviewDetailPage ? "max-w-[95vw]" : "max-w-6xl";
  const mainClass = `${containerClass} mx-auto p-4 w-full ${
    isReviewDetailPage ? "flex-1 min-h-0 flex flex-col overflow-hidden" : "flex-1"
  }`;
  const unreadCount = MOCK_NOTIFICATIONS.filter((item) => item.unread).length;

  const handleLogout = (e) => {
    e.preventDefault();
    dispatch(logoutRequest());
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
                end={item.end}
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
          <div className="flex items-center gap-3">
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setIsNotificationOpen((prev) => !prev)}
                className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
                aria-label="Open notifications"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5 text-slate-600"
                >
                  <path
                    d="M15 17H9M18 8C18 6.4087 17.3679 4.88258 16.2426 3.75736C15.1174 2.63214 13.5913 2 12 2C10.4087 2 8.88258 2.63214 7.75736 3.75736C6.63214 4.88258 6 6.4087 6 8V11.528C6 12.4635 5.737 13.3802 5.241 14.173L4 16.157V17H20V16.157L18.759 14.173C18.263 13.3802 18 12.4635 18 11.528V8Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] leading-4 text-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotificationOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-800">
                      Notifications
                    </p>
                    <p className="text-xs text-slate-500">
                      UI preview only - waiting for API integration
                    </p>
                  </div>

                  <div className="max-h-72 overflow-auto">
                    {MOCK_NOTIFICATIONS.map((item) => (
                      <div
                        key={item.id}
                        className={`px-4 py-3 border-b border-slate-100 last:border-b-0 ${
                          item.unread ? "bg-violet-50/60" : "bg-white"
                        }`}
                      >
                        <p className="text-sm font-medium text-slate-800">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.detail}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-2">
                          {item.time}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="text-sm font-semibold text-slate-600 hover:text-rose-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className={mainClass}>
        <Outlet />
      </main>
    </div>
  );
}

export default LayoutReviewer;
