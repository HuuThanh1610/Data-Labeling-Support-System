import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutRequest } from "../feature/auth/authSlice";
import {
  addAnnotatorNotification,
  markAllAnnotatorNotificationsAsRead,
  selectAnnotatorNotifications,
} from "../feature/annotator/annotatorSlice";
import notificationIcon from "../assets/notification.svg";
import useRealtimeRefresh from "../hooks/useRealtimeRefresh";
import { fetchMyTasks } from "../feature/annotator/annotatorAPI";

const navItems = [
  { to: "/annotator/tasks", label: "My Tasks", end: true },
  { to: "/annotator/relabel", label: "Re-label", end: true },
  { to: "/annotator/tasks/history", label: "Task History", end: true },
];

const ANNOTATOR_TASK_REFRESH_TOPIC = "/topic/annotator-tasks/refresh";
const PROJECT_TASK_REFRESH_EVENT = "PROJECT_TASK_REFRESH_REQUIRED";
const TASKS_AUTO_CREATED_EVENT = "TASKS_AUTO_CREATED";
const RELABEL_REQUESTED_REASON = "RELABEL_REQUESTED";

const toRawStatus = (status) => String(status || "").trim().toUpperCase();
const toTaskId = (task) => String(task?.id ?? "");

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

function LayoutAnnotator() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const notifications = useSelector(selectAnnotatorNotifications);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const notificationRef = useRef(null);
  const previousTasksRef = useRef([]);
  const hasBootstrappedTasksRef = useRef(false);
  const isSyncingRef = useRef(false);
  const unreadCount = (notifications || []).filter((item) => item.unread).length;

  const handleLogout = (e) => {
    e.preventDefault();
    dispatch(logoutRequest());
  };

  const handleNotificationClick = (notification) => {
    if (!notification) return;
    setIsNotificationOpen(false);
    navigate(notification.route || "/annotator/tasks", {
      state: {
        focusAnnotatorTaskId: notification.focusAnnotatorTaskId || null,
        notificationId: notification.id || null,
      },
    });
  };

  useEffect(() => {
    let cancelled = false;

    const bootstrapTasksSnapshot = async () => {
      if (!user?.id) return;
      try {
        const tasks = await fetchMyTasks("todo");
        if (cancelled) return;
        previousTasksRef.current = Array.isArray(tasks) ? tasks : [];
        hasBootstrappedTasksRef.current = true;
      } catch {
        if (cancelled) return;
        previousTasksRef.current = [];
        hasBootstrappedTasksRef.current = true;
      }
    };

    bootstrapTasksSnapshot();
    return () => {
      cancelled = true;
      previousTasksRef.current = [];
      hasBootstrappedTasksRef.current = false;
    };
  }, [user?.id]);

  useRealtimeRefresh({
    enabled: Boolean(user?.id),
    topics: [ANNOTATOR_TASK_REFRESH_TOPIC],
    debounceMs: 700,
    onRefresh: async ({ payload }) => {
      const eventType = String(payload?.type || "").toUpperCase();
      const reason = String(payload?.reason || "").toUpperCase();
      const shouldHandleRelabel =
        eventType === PROJECT_TASK_REFRESH_EVENT &&
        reason === RELABEL_REQUESTED_REASON;
      const shouldHandleAutoCreated = eventType === TASKS_AUTO_CREATED_EVENT;

      if (!shouldHandleRelabel && !shouldHandleAutoCreated) return;
      if (payload && payload.reloadAnnotatorTasks === false) return;
      if (isSyncingRef.current) return;

      isSyncingRef.current = true;
      try {
        const currentTasks = await fetchMyTasks("todo");
        if (!hasBootstrappedTasksRef.current) {
          previousTasksRef.current = Array.isArray(currentTasks) ? currentTasks : [];
          hasBootstrappedTasksRef.current = true;
          return;
        }

        const previousTasks = previousTasksRef.current || [];
        const previousTaskMap = new Map(
          previousTasks
            .map((task) => [toTaskId(task), task])
            .filter(([taskId]) => Boolean(taskId)),
        );

        if (shouldHandleRelabel) {
          currentTasks.forEach((task) => {
            const taskId = toTaskId(task);
            if (!taskId) return;

            const currentStatus = toRawStatus(task.status);
            const previousStatus = toRawStatus(previousTaskMap.get(taskId)?.status);
            const movedToRework =
              currentStatus === "REWORK_REQUIRED" &&
              previousStatus !== "REWORK_REQUIRED";

            if (!movedToRework) return;
            dispatch(
              addAnnotatorNotification({
                title: "Reviewer requested relabel",
                detail: `${
                  task?.projectName || "A project"
                } has a task that needs relabel.`,
                route: "/annotator/relabel",
                focusAnnotatorTaskId: task.id,
              }),
            );
          });
        }

        if (shouldHandleAutoCreated) {
          const newlyAssignedTasks = currentTasks.filter((task) => {
            const taskId = toTaskId(task);
            if (!taskId || previousTaskMap.has(taskId)) return false;

            const currentStatus = toRawStatus(task.status);
            return (
              currentStatus === "ASSIGNED" ||
              currentStatus === "IN_PROGRESS" ||
              currentStatus === "REWORK_REQUIRED"
            );
          });

          if (newlyAssignedTasks.length > 0) {
            const firstTask = newlyAssignedTasks[0];
            const title =
              newlyAssignedTasks.length > 1
                ? "New tasks assigned"
                : "New task assigned";
            const detail =
              newlyAssignedTasks.length > 1
                ? `You have ${newlyAssignedTasks.length} new tasks assigned automatically.`
                : `${firstTask?.projectName || "A project"} assigned a new task to you.`;

            dispatch(
              addAnnotatorNotification({
                title,
                detail,
                route:
                  toRawStatus(firstTask?.status) === "REWORK_REQUIRED"
                    ? "/annotator/relabel"
                    : "/annotator/tasks",
                focusAnnotatorTaskId: firstTask?.id ?? null,
              }),
            );
          }
        }

        previousTasksRef.current = Array.isArray(currentTasks) ? currentTasks : [];
      } finally {
        isSyncingRef.current = false;
      }
    },
  });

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

  useEffect(() => {
    if (!location.pathname?.startsWith("/annotator/")) {
      setIsNotificationOpen(false);
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="text-lg font-semibold text-blue-600">
            SnapLabel Annotator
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
                      ? "text-blue-700 bg-blue-50"
                      : "text-slate-600 hover:text-blue-700 hover:bg-slate-100"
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
                      dispatch(markAllAnnotatorNotificationsAsRead());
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
                          item.unread ? "bg-blue-50/70" : "bg-white"
                        } w-full text-left hover:bg-blue-50 transition-colors`}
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
      <main className="max-w-6xl mx-auto p-4">
        <Outlet />
      </main>
    </div>
  );
}

export default LayoutAnnotator;
