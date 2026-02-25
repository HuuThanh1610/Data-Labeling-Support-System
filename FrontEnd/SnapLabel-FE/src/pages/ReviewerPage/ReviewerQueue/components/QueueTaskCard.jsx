import React from "react";
import { useNavigate } from "react-router-dom";

const STATUS_LABEL = {
  pending: { text: "Chờ review", cls: "bg-amber-100 text-amber-700" },
  in_review: { text: "Đang review", cls: "bg-blue-100 text-blue-700" },
  done: { text: "Hoàn thành", cls: "bg-emerald-100 text-emerald-700" },
};

const TYPE_LABEL = {
  classification: {
    text: "Phân loại ảnh",
    cls: "bg-violet-100 text-violet-700",
  },
  bounding_box: { text: "Phát hiện đối tượng", cls: "bg-sky-100 text-sky-700" },
};

function QueueTaskCard({ task }) {
  const navigate = useNavigate();
  const reviewed = task.approvedCount + task.rejectedCount;
  const progress =
    task.itemsCount > 0 ? Math.round((reviewed / task.itemsCount) * 100) : 0;

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-slate-800">{task.projectName}</h3>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_LABEL[task.annotationType]?.cls}`}
            >
              {TYPE_LABEL[task.annotationType]?.text}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_LABEL[task.status]?.cls}`}
            >
              {STATUS_LABEL[task.status]?.text}
            </span>
          </div>

          <p className="text-sm text-slate-500 mb-3">
            {task.datasetName} &bull; Annotator: {task.annotatorName} &bull;
            Nộp: {task.submittedAt}
          </p>

          <div className="flex items-center gap-3">
            <div className="flex-1 bg-slate-100 rounded-full h-2">
              <div
                className="bg-violet-500 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs text-slate-500 min-w-fit">
              {reviewed}/{task.itemsCount} items ({progress}%)
            </span>
          </div>

          {task.status !== "pending" && (
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              <span className="text-emerald-600 font-medium">
                ✅ {task.approvedCount} duyệt
              </span>
              <span className="text-rose-600 font-medium">
                ❌ {task.rejectedCount} từ chối
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 shrink-0">
          {task.status === "pending" && (
            <button
              onClick={() => navigate(`/reviewer/review/${task.id}`)}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Bắt đầu review
            </button>
          )}
          {task.status === "in_review" && (
            <button
              onClick={() => navigate(`/reviewer/review/${task.id}`)}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Tiếp tục review
            </button>
          )}
          {task.status === "done" && (
            <button
              onClick={() => navigate(`/reviewer/review/${task.id}`)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition-colors"
            >
              Xem lại
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default QueueTaskCard;
