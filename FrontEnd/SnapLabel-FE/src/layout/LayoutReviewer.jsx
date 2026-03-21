import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutRequest } from "../feature/auth/authSlice";
import {
  markAllReviewerNotificationsAsRead,
  selectReviewerNotifications,
} from "../feature/reviewer/reviewerSlice";
import notificationIcon from "../assets/notification.svg";

const navItems = [
  { to: "/reviewer/queue", label: "Review Queue", end: true },
  { to: "/reviewer/re-review", label: "Re-review", end: true },
  { to: "/reviewer/history", label: "History", end: true },
];

const formatRelativeTime = (isoTime) => {
  const timestamp = new Date(isoTime).getTime();
  if (!Number.isFinite(timestamp)) return "Just now";
  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffSeconds = Math.floor(diffMs / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

function LayoutReviewer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const notifications = useSelector(selectReviewerNotifications);
  const location = useLocation();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const notificationRef = useRef(null);
  const isReviewDetailPage = location.pathname.startsWith("/reviewer/review");
  const containerClass = isReviewDetailPage ? "max-w-[95vw]" : "max-w-6xl";
  const mainClass = `${containerClass} mx-auto p-4 w-full ${
    isReviewDetailPage ? "flex-1 min-h-0 flex flex-col overflow-hidden" : "flex-1"
  }`;
  const unreadCount = (notifications || []).filter((item) => item.unread).length;

  const handleLogout = (e) => {
    e.preventDefault();
    dispatch(logoutRequest());
  };

  const handleNotificationClick = (notification) => {
    if (!notification) return;
    setIsNotificationOpen(false);
    navigate(notification.route || "/reviewer/queue", {
      state: {
        focusReviewTaskId: notification.focusReviewTaskId || null,
        notificationId: notification.id || null,
      },
    });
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
                onClick={() => {
                  setIsNotificationOpen((prev) => {
                    const nextOpen = !prev;
                    if (nextOpen) {
                      dispatch(markAllReviewerNotificationsAsRead());
                    }
                    return nextOpen;
                  });
                }}
                className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
                aria-label="Open notifications"
              >
                <img
                  src={notificationIcon}
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 object-contain"
                />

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
                  </div>

                  <div className="max-h-72 overflow-auto">
                    {notifications.length === 0 && (
                      <p className="px-4 py-6 text-xs text-slate-500 text-center">
                        Chua co thong bao moi.
                      </p>
                    )}
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`px-4 py-3 border-b border-slate-100 last:border-b-0 ${
                          item.unread ? "bg-violet-50/60" : "bg-white"
                        } w-full text-left hover:bg-violet-50/80 transition-colors`}
                      >
                        <p className="text-sm font-medium text-slate-800">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.detail}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-2">
                          {formatRelativeTime(item.createdAt)}
                        </p>
                      </button>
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
