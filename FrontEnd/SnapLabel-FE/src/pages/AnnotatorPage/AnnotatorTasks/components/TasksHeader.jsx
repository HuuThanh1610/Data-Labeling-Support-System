import React from "react";

const ACTIVE_STATS = [
  {
    key: "assigned",
    label: "Assigned",
    cardClass: "bg-amber-50",
    textClass: "text-amber-600",
  },
  {
    key: "in_progress",
    label: "In Progress",
    cardClass: "bg-blue-50",
    textClass: "text-blue-600",
  },
  {
    key: "submitted",
    label: "Submitted",
    cardClass: "bg-purple-50",
    textClass: "text-purple-600",
  },
  {
    key: "rejected",
    label: "Rejected",
    cardClass: "bg-rose-50",
    textClass: "text-rose-600",
  },
];

const HISTORY_STATS = [
  {
    key: "approved",
    label: "Approved",
    cardClass: "bg-emerald-50",
    textClass: "text-emerald-600",
  },
  {
    key: "expired",
    label: "Expired",
    cardClass: "bg-slate-100",
    textClass: "text-slate-700",
  },
];

const TasksHeader = ({ tasks, title = "Task List", variant = "active" }) => {
  const statsConfig = variant === "history" ? HISTORY_STATS : ACTIVE_STATS;

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <div className="flex items-start justify-between flex-col gap-4 xl:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 mb-1">{title}</h1>
          <p className="text-slate-500 text-sm">
            Manage and track the progress of your assigned tasks.
          </p>
        </div>

        <div className="flex gap-4 text-center flex-wrap">
          <div className="px-4 py-2 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-800">{tasks.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Total</div>
          </div>

          {statsConfig.map((stat) => (
            <div key={stat.key} className={`px-4 py-2 rounded-lg ${stat.cardClass}`}>
              <div className={`text-2xl font-bold ${stat.textClass}`}>
                {tasks.filter((task) => task.status === stat.key).length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TasksHeader;
