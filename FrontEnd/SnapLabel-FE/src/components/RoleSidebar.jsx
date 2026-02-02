import React from "react";
import { NavLink } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logoutRequest } from "../feature/auth/authSlice";

const Icon = ({ name }) => {
  const cls = "h-5 w-5";
  const icons = {
    dashboard: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 9h7V3H3v6Zm0 12h7v-8H3v8Zm11 0h7v-6h-7v6Zm0-12h7V3h-7v6Z" />
      </svg>
    ),
    users: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-3 7H7a4 4 0 0 0-4 4v1h18v-1a4 4 0 0 0-4-4h-4Z" />
      </svg>
    ),
    projects: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
      </svg>
    ),
    queue: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 7h14M5 12h10M5 17h6" />
      </svg>
    ),
    people: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.5 0-6 1.8-6 4v1h12v-1c0-2.2-2.5-4-6-4Z" />
      </svg>
    ),
    reports: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 4h9l5 5v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 13h6m-6 4h6m-6-8h2" />
      </svg>
    ),
    settings: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="m12 3 1.7 3.5 3.8.6-2.8 2.8.7 3.9-3.4-1.8-3.4 1.8.7-3.9L6.5 7l3.8-.6L12 3Z" />
      </svg>
    ),
    dataset: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 5h16v4H4V5Zm0 6h16v8H4v-8Zm7-6v4m2-4v4" />
      </svg>
    ),
    labels: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 7a2 2 0 0 1 2-2h6l8 7-8 7H6a2 2 0 0 1-2-2V7Z" />
      </svg>
    ),
    export: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 3v12m0 0 4-4m-4 4-4-4m-2 8h12" />
      </svg>
    ),
    tasks: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 7h14M5 12h14M5 17h9" />
      </svg>
    ),
    review: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 5h16v11H5.5L4 17.5V5Zm4 5h8m-8 3h5m-5-6h8" />
      </svg>
    ),
    audit: (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 4h9l5 5v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 13h6m-6 4h3" />
      </svg>
    ),
  };
  return icons[name] ?? null;
};

const sidebarConfigs = {
  admin: {
    title: "SnapLabel Admin",
    accentText: "text-indigo-600",
    active: "bg-indigo-50 text-indigo-700 border-indigo-200",
    hover: "hover:text-indigo-700 hover:bg-slate-100",
    items: [
      { to: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
      { to: "/admin/users", label: "Users", icon: "users" },
      { to: "/admin/roles", label: "Roles & Permissions", icon: "tasks" },
      { to: "/admin/system", label: "System Config", icon: "settings" },
      { to: "/admin/audit", label: "Audit Log", icon: "audit" },
    ],
  },
  manager: {
    title: "SnapLabel Manager",
    accentText: "text-emerald-600",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hover: "hover:text-emerald-700 hover:bg-slate-100",
    items: [
      { to: "/manager/dashboard", label: "Dashboard", icon: "dashboard" },
      { to: "/manager/projects", label: "Projects", icon: "projects" },
      { to: "/manager/datasets", label: "Datasets", icon: "dataset" },
      { to: "/manager/labels", label: "Label Schemas", icon: "labels" },
      { to: "/manager/queue", label: "Review Queue", icon: "queue" },
      { to: "/manager/tasks", label: "Task Assignment", icon: "tasks" },
      { to: "/manager/reports", label: "Quality", icon: "reports" },
      { to: "/manager/export", label: "Export", icon: "export" },
      { to: "/manager/settings", label: "Settings", icon: "settings" },
    ],
  },
  reviewer: {
    title: "SnapLabel Reviewer",
    accentText: "text-emerald-600",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hover: "hover:text-emerald-700 hover:bg-slate-100",
    items: [
      { to: "/reviewer/dashboard", label: "Dashboard", icon: "dashboard" },
      { to: "/reviewer/queue", label: "Review Queue", icon: "review" },
      { to: "/reviewer/history", label: "Review History", icon: "reports" },
    ],
  },
  annotator: {
    title: "SnapLabel Annotator",
    accentText: "text-emerald-600",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hover: "hover:text-emerald-700 hover:bg-slate-100",
    items: [
      { to: "/annotator/dashboard", label: "Dashboard", icon: "dashboard" },
      { to: "/annotator/tasks", label: "My Tasks", icon: "tasks" },
      { to: "/annotator/workspace", label: "Workspace", icon: "projects" },
      { to: "/annotator/guideline", label: "Guidelines", icon: "labels" },
      { to: "/annotator/feedback", label: "Feedback", icon: "review" },
      { to: "/annotator/ai-assist", label: "AI Assist", icon: "reports" },
    ],
  },
};

function RoleSidebar({ role = "manager" }) {
  const dispatch = useDispatch();
  const config = sidebarConfigs[role] || sidebarConfigs.manager;

  const handleLogout = (e) => {
    e.preventDefault();
    dispatch(logoutRequest());
  };

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 shadow-sm hidden md:flex md:flex-col sticky top-0 h-screen">
      <div className="px-5 py-6">
        <div className={`text-xl font-semibold ${config.accentText}`}>
          {config.title}
        </div>
        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
          Workspace
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
        {config.items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                isActive
                  ? config.active
                  : `text-slate-700 border-transparent ${config.hover}`
              }`
            }
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 px-3 py-4">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50">
          <div className="h-9 w-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-semibold">
            U
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">You</p>
            <p className="text-xs text-slate-500">Workspace</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}

export default RoleSidebar;
