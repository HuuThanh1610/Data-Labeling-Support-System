import React, { useState, useEffect } from "react";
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

const mockTasks = [
  {
    id: 1,
    projectName: "Animal Classification Project",
    datasetName: "Animals Dataset V2",
    annotatorName: "Nguyen Van A",
    submittedAt: "2026-02-24",
    itemsCount: 150,
    annotationType: "classification",
    status: "pending",
    approvedCount: 0,
    rejectedCount: 0,
  },
  {
    id: 2,
    projectName: "Medical Images Analysis",
    datasetName: "X-Ray Scans",
    annotatorName: "Tran Thi B",
    submittedAt: "2026-02-23",
    itemsCount: 80,
    annotationType: "bounding_box",
    status: "in_review",
    approvedCount: 40,
    rejectedCount: 5,
  },
  {
    id: 3,
    projectName: "Document Classification",
    datasetName: "Legal Documents",
    annotatorName: "Le Van C",
    submittedAt: "2026-02-22",
    itemsCount: 60,
    annotationType: "classification",
    status: "done",
    approvedCount: 55,
    rejectedCount: 5,
  },
  {
    id: 4,
    projectName: "Vehicle Detection",
    datasetName: "Street Cameras",
    annotatorName: "Pham Thi D",
    submittedAt: "2026-02-25",
    itemsCount: 200,
    annotationType: "bounding_box",
    status: "pending",
    approvedCount: 0,
    rejectedCount: 0,
  },
  {
    id: 5,
    projectName: "Food Recognition",
    datasetName: "Vietnamese Dishes",
    annotatorName: "Hoang Van E",
    submittedAt: "2026-02-21",
    itemsCount: 120,
    annotationType: "classification",
    status: "done",
    approvedCount: 110,
    rejectedCount: 10,
  },
];

function ReviewerQueuePage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setTasks(mockTasks);
  }, []);

  const filtered = tasks.filter((t) => {
    const matchStatus = filterStatus === "all" || t.status === filterStatus;
    const matchSearch =
      t.projectName.toLowerCase().includes(search.toLowerCase()) ||
      t.annotatorName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    in_review: tasks.filter((t) => t.status === "in_review").length,
    done: tasks.filter((t) => t.status === "done").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Review Queue</h1>
        <p className="text-slate-500 text-sm">
          Danh sách các annotation task cần được review.
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { key: "all", label: "Tất cả", color: "slate" },
          { key: "pending", label: "Chờ review", color: "amber" },
          { key: "in_review", label: "Đang review", color: "blue" },
          { key: "done", label: "Hoàn thành", color: "emerald" },
        ].map(({ key, label, color }) => (
          <button
            key={key}
            onClick={() => setFilterStatus(key)}
            className={`bg-white rounded-xl p-4 shadow-sm border transition-all text-left ${
              filterStatus === key
                ? `border-${color}-400 ring-1 ring-${color}-300`
                : "border-slate-100 hover:border-slate-300"
            }`}
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {counts[key]}
            </p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
        <input
          type="text"
          placeholder="Tìm kiếm theo tên project hoặc annotator..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
        />
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-100">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-slate-500">Không tìm thấy task nào.</p>
          </div>
        )}

        {filtered.map((task) => {
          const reviewed = task.approvedCount + task.rejectedCount;
          const progress =
            task.itemsCount > 0
              ? Math.round((reviewed / task.itemsCount) * 100)
              : 0;

          return (
            <div
              key={task.id}
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-semibold text-slate-800">
                      {task.projectName}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        TYPE_LABEL[task.annotationType]?.cls
                      }`}
                    >
                      {TYPE_LABEL[task.annotationType]?.text}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        STATUS_LABEL[task.status]?.cls
                      }`}
                    >
                      {STATUS_LABEL[task.status]?.text}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-3">
                    {task.datasetName} &bull; Annotator: {task.annotatorName}{" "}
                    &bull; Nộp: {task.submittedAt}
                  </p>

                  {/* Progress */}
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
        })}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
