import React from "react";

const STATUS_MAP = {
  assigned: { label: "Assigned", class: "bg-amber-100 text-amber-700" },
  in_progress: { label: "In Progress", class: "bg-blue-100 text-blue-700" },
  rework_required: {
    label: "Needs relabel",
    class: "bg-orange-100 text-orange-700",
  },
  submitted: { label: "Submitted", class: "bg-purple-100 text-purple-700" },
  overdue: { label: "Overdue", class: "bg-rose-100 text-rose-700" },
};

const getStatusBadge = (status) => {
  const config = STATUS_MAP[status] || STATUS_MAP.assigned;
  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${config.class}`}
    >
      {config.label}
    </span>
  );
};

const toDateOnly = (value) => {
  if (!value) return null;

  const raw = String(value).split("T")[0];
  const [year, month, day] = raw.split("-").map(Number);

  if (year && month && day) {
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const getDaysRemaining = (dueDate) => {
  const due = toDateOnly(dueDate);
  if (!due) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      text: `${Math.abs(diffDays)} days overdue`,
      class: "text-rose-600",
    };
  }
  if (diffDays === 0) return { text: "Today", class: "text-amber-600" };
  if (diffDays === 1) return { text: "Tomorrow", class: "text-amber-600" };
  if (diffDays <= 3) return { text: `${diffDays} days`, class: "text-amber-600" };
  return { text: `${diffDays} days`, class: "text-slate-600" };
};

const TaskCard = ({
  task,
  onStart = () => {},
  onDetail = () => {},
  onViewGuideline = () => {},
  isLoading = false,
  mode = "active",
  isHighlighted = false,
  cardId = "",
}) => {
  const daysRemaining = getDaysRemaining(task.dueDate);
  const progress = Math.round(task.progress ?? 0);
  const canOpenAnnotation =
    mode === "active" &&
    (task.status === "assigned" ||
      task.status === "in_progress" ||
      task.status === "rework_required");
  const canViewSubmittedDetail = mode === "active" && task.status === "submitted";
  const canReviewHistory =
    mode === "history" && (task.status === "submitted" || task.status === "overdue");

  return (
    <div
      id={cardId || undefined}
      className={`bg-white rounded-xl p-6 shadow-sm border border-slate-100 transition-all ${
        isHighlighted
          ? "ring-2 ring-orange-400 bg-orange-50/30 animate-pulse"
          : "hover:shadow-md"
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-slate-800">{task.projectName}</h3>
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3 flex-wrap items-center">
          {canOpenAnnotation && (
            <button
              onClick={() => onStart(task)}
              disabled={isLoading}
              className={`text-white py-2 px-4 rounded-lg transition-colors font-medium disabled:opacity-50 ${
                task.status === "in_progress"
                  ? "bg-emerald-500 hover:bg-emerald-600"
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
            >
              {isLoading
                ? "Opening..."
                : task.status === "rework_required"
                  ? "Start relabel"
                  : task.status === "in_progress"
                  ? "Continue annotation"
                  : "Start annotation"}
            </button>
          )}

          {canReviewHistory && (
            <button
              onClick={() => onStart(task)}
              disabled={isLoading}
              className={`text-white py-2 px-4 rounded-lg transition-colors font-medium disabled:opacity-50 ${
                task.status === "overdue"
                  ? "bg-slate-600 hover:bg-slate-700"
                  : "bg-emerald-500 hover:bg-emerald-600"
              }`}
            >
              {isLoading ? "Opening..." : "View detail"}
            </button>
          )}

          {canViewSubmittedDetail && (
            <button
              onClick={() => onDetail(task)}
              disabled={isLoading}
              className="text-white py-2 px-4 rounded-lg transition-colors font-medium disabled:opacity-50 bg-emerald-500 hover:bg-emerald-600"
            >
              {isLoading ? "Opening..." : "View detail"}
            </button>
          )}

          {mode === "active" && task.status === "submitted" && (
            <span className="py-2 px-4 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 text-sm font-medium">
              Waiting for review
            </span>
          )}

          {mode === "history" && task.status === "submitted" && (
            <span className="py-2 px-4 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-medium">
              Submitted successfully
            </span>
          )}

          {mode === "history" && task.status === "overdue" && (
            <span className="py-2 px-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm font-medium">
              Task overdue
            </span>
          )}
        </div>

        {task.projectId && (
          <button
            onClick={() => onViewGuideline(task)}
            className="py-2 px-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium transition-colors shrink-0 self-start sm:self-auto"
          >
            View guideline
          </button>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
