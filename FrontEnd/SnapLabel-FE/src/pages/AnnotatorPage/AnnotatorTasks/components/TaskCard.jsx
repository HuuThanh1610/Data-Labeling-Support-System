import React from "react";
import { useNavigate } from "react-router-dom";

const STATUS_MAP = {
  pending: { label: "Pending", class: "bg-yellow-100 text-yellow-700" },
  in_progress: { label: "In Progress", class: "bg-blue-100 text-blue-700" },
  completed: { label: "Submitted", class: "bg-purple-100 text-purple-700" },
  approved: { label: "Approved", class: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Rejected", class: "bg-rose-100 text-rose-700" },
};

const getStatusBadge = (status) => {
  const config = STATUS_MAP[status] || STATUS_MAP.pending;
  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${config.class}`}
    >
      {config.label}
    </span>
  );
};

const getDaysRemaining = (dueDate) => {
  if (!dueDate) return null;
  const today = new Date();
  const due = new Date(dueDate);
  const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0)
    return {
      text: `${Math.abs(diffDays)} days overdue`,
      class: "text-rose-600",
    };
  if (diffDays === 0) return { text: "Today", class: "text-amber-600" };
  if (diffDays === 1) return { text: "Tomorrow", class: "text-amber-600" };
  if (diffDays <= 3)
    return { text: `${diffDays} days`, class: "text-amber-600" };
  return { text: `${diffDays} days`, class: "text-slate-600" };
};

const TaskCard = ({ task, onStart }) => {
  const navigate = useNavigate();
  const daysRemaining = getDaysRemaining(task.dueDate);

  // Dùng progress từ backend, làm tròn hiển thị
  const progress = Math.round(task.progress ?? 0);

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-slate-800">
              {task.projectName}
            </h3>
            {getStatusBadge(task.status)}
          </div>
          <p className="text-sm text-slate-500">{task.description}</p>
        </div>
        {daysRemaining && (
          <div className="text-right text-sm text-slate-600 ml-4 shrink-0">
            <div className="mb-1">
              Remaining:{" "}
              <span className={`${daysRemaining.class} font-medium`}>
                {daysRemaining.text}
              </span>
            </div>
            <div>Due: {task.dueDate}</div>
          </div>
        )}
      </div>

      {/* ✅ Gộp lại 1 div, bỏ div trùng lặp */}
      <div className="flex items-center gap-4 text-sm text-slate-600 mb-4 flex-wrap">
        {task.assignedDate && <span>📅 Started: {task.assignedDate}</span>}
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">Progress</span>
          <span className="text-sm text-slate-600">{progress}%</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              progress === 100 ? "bg-emerald-500" : "bg-blue-500"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex gap-3">
        {task.status === "pending" && (
          <button
            onClick={() => onStart(task)}
            className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
          >
            Start annotation
          </button>
        )}
        {task.status === "in_progress" && (
          <button
            onClick={() => onStart(task)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
          >
            Continue annotation
          </button>
        )}
        {task.status === "rejected" && (
          <button
            onClick={() => onStart(task)}
            className="bg-rose-500 hover:bg-rose-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
          >
            Re-annotate
          </button>
        )}
        {task.status === "approved" && (
          <button
            onClick={() => onStart(task)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
          >
            View annotation
          </button>
        )}
        <button className="border border-slate-200 hover:bg-slate-50 text-slate-700 py-2 px-4 rounded-lg transition-colors font-medium">
          View details
        </button>
        <button className="border border-slate-200 hover:bg-slate-50 text-slate-700 py-2 px-4 rounded-lg transition-colors font-medium">
          View guidelines
        </button>
      </div>
    </div>
  );
};

export default TaskCard;
