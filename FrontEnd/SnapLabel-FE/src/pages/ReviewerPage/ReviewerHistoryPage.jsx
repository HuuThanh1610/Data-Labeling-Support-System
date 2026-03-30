import React, { useEffect, useMemo, useState } from "react";
import QueueTaskCard from "./ReviewerQueue/components/QueueTaskCard";
import { fetchReviewTasksByScope } from "../../feature/reviewer/reviewerAPI";

const SKELETON_TASK_COUNT = 3;

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return String(dateString).split("T")[0];
};

const toCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toPercent = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(100, Math.max(0, parsed));
};

const normalizeTaskStatus = (status) => {
  const raw = String(status || "").toUpperCase();
  if (raw === "PENDING_REVIEW") return "pending";
  if (raw === "IN_PROGRESS") return "in_progress";
  if (raw === "COMPLETED") return "completed";
  return "pending";
};

const resolveOverdue = (status, dueDate, backendOverdue) => {
  if (status === "completed") return false;
  const dueTimestamp = dueDate ? new Date(dueDate).getTime() : NaN;
  const isPastDue = Number.isFinite(dueTimestamp) && dueTimestamp < Date.now();
  return Boolean(backendOverdue) || isPastDue;
};

const mapReviewTask = (task) => {
  const totalCount = toCount(task.totalAnnotations);
  const reviewedCount = toCount(task.reviewedAnnotations);
  const needReviewCount = toCount(task.pendingAnnotations);
  const approvedCount = toCount(task.approvedAnnotations);
  const rejectedCount = toCount(task.rejectedAnnotations);
  const status = normalizeTaskStatus(task.status);
  const assignedDate = task.assignedDate || null;
  const dueDate = task.dueDate || null;
  const progressFromApi = toPercent(task.progress);
  const progressPercent =
    progressFromApi !== null
      ? progressFromApi
      : totalCount > 0
        ? (reviewedCount / totalCount) * 100
        : 0;
  const isOverdue = resolveOverdue(status, dueDate, task.isOverdue);

  return {
    id: task.id,
    reviewTaskId: task.id ?? null,
    annotatorTaskId: task.annotatorTaskId ?? null,
    projectId: task.projectId ?? null,
    projectName: task.projectName || "N/A",
    annotatorNamesText: task.annotatorName || "N/A",
    totalCount,
    reviewedCount,
    needReviewCount,
    approvedCount,
    rejectedCount,
    progressPercent,
    status,
    assignedDate,
    dueDate,
    submittedAt: formatDate(assignedDate),
    dueAt: formatDate(dueDate),
    isOverdue,
    latestTimestamp: assignedDate ? new Date(assignedDate).getTime() : 0,
  };
};

function HistoryTaskCardSkeleton() {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 animate-pulse">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-5 w-20 rounded-full bg-slate-200" />
          </div>
          <div className="h-4 w-72 rounded bg-slate-200" />
          <div className="h-2 w-full rounded bg-slate-200" />
          <div className="h-4 w-56 rounded bg-slate-200" />
          <div className="h-10 w-32 rounded-lg bg-slate-200" />
        </div>
        <div className="h-10 w-32 rounded-lg bg-slate-200 shrink-0" />
      </div>
    </div>
  );
}

function ReviewerHistoryPage() {
  const [completedTasks, setCompletedTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const [completed, overdue] = await Promise.all([
          fetchReviewTasksByScope("completed"),
          fetchReviewTasksByScope("overdue"),
        ]);

        if (!isMounted) return;
        setCompletedTasks(Array.isArray(completed) ? completed : []);
        setOverdueTasks(Array.isArray(overdue) ? overdue : []);
      } catch (apiError) {
        if (!isMounted) return;
        setError(
          apiError?.response?.data?.message ||
            apiError?.message ||
            "Failed to load review history",
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  const completedMapped = useMemo(
    () => completedTasks.map(mapReviewTask),
    [completedTasks],
  );
  const overdueMapped = useMemo(
    () => overdueTasks.map(mapReviewTask),
    [overdueTasks],
  );
  const historyTasks = useMemo(() => {
    const taskMap = new Map();
    [...completedMapped, ...overdueMapped].forEach((task) => {
      if (!task?.id) return;
      taskMap.set(String(task.id), task);
    });
    return Array.from(taskMap.values()).sort(
      (a, b) => b.latestTimestamp - a.latestTimestamp,
    );
  }, [completedMapped, overdueMapped]);

  const normalizedQuery = search.trim().toLowerCase();
  const visibleHistoryTasks = useMemo(
    () =>
      historyTasks.filter((task) => {
        if (statusFilter === "completed" && task.status !== "completed") {
          return false;
        }
        if (statusFilter === "overdue" && !task.isOverdue) {
          return false;
        }
        if (!normalizedQuery) return true;
        return (
          task.projectName.toLowerCase().includes(normalizedQuery) ||
          task.annotatorNamesText.toLowerCase().includes(normalizedQuery)
        );
      }),
    [historyTasks, normalizedQuery, statusFilter],
  );
  const historyStats = useMemo(
    () => ({
      total: visibleHistoryTasks.length,
      completed: visibleHistoryTasks.filter(
        (task) => task.status === "completed",
      ).length,
      overdue: visibleHistoryTasks.filter((task) => task.isOverdue).length,
      approved: visibleHistoryTasks.reduce(
        (sum, item) => sum + toCount(item.approvedCount),
        0,
      ),
      rejected: visibleHistoryTasks.reduce(
        (sum, item) => sum + toCount(item.rejectedCount),
        0,
      ),
    }),
    [visibleHistoryTasks],
  );
  const hasAnyHistoryTasks = historyTasks.length > 0;

  if (error && !hasAnyHistoryTasks) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between gap-4 flex-col lg:flex-row">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">
              Review History
            </h1>
            <p className="text-slate-500 text-sm">
              Track completed and overdue review tasks.
            </p>
          </div>

          <div className="flex gap-2 text-center flex-wrap lg:justify-end">
            <div className="px-3 py-2 bg-slate-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-slate-800">
                {loading && !hasAnyHistoryTasks ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  historyStats.total
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Total</div>
            </div>
            <div className="px-3 py-2 bg-emerald-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-emerald-700">
                {loading && !hasAnyHistoryTasks ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  historyStats.completed
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Completed</div>
            </div>
            <div className="px-3 py-2 bg-rose-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-rose-700">
                {loading && !hasAnyHistoryTasks ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  historyStats.overdue
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Overdue</div>
            </div>
            <div className="px-3 py-2 bg-emerald-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-emerald-700">
                {loading && !hasAnyHistoryTasks ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  historyStats.approved
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Approved</div>
            </div>
            <div className="px-3 py-2 bg-rose-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-rose-700">
                {loading && !hasAnyHistoryTasks ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  historyStats.rejected
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Rejected</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            placeholder="Search by project or annotator..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="md:w-52 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
          >
            <option value="all">All status</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">History Tasks</h2>
          <span className="text-xs text-slate-500">
            {visibleHistoryTasks.length} task(s)
          </span>
        </div>
        {loading && hasAnyHistoryTasks && (
          <p className="text-xs text-slate-400">Refreshing task data...</p>
        )}
        {error && hasAnyHistoryTasks && (
          <p className="text-xs text-rose-500">{error}</p>
        )}

        {loading && !hasAnyHistoryTasks && (
          Array.from({ length: SKELETON_TASK_COUNT }).map((_, index) => (
            <HistoryTaskCardSkeleton key={`history-skeleton-${index}`} />
          ))
        )}
        {!loading && visibleHistoryTasks.length === 0 ? (
          <div className="bg-white rounded-xl p-8 border border-slate-100 text-center text-slate-500 text-sm">
            No history tasks found.
          </div>
        ) : (
          visibleHistoryTasks.map((task) => (
            <QueueTaskCard
              key={`history-${task.id}`}
              task={task}
              allowViewDetailWhenNoPending
              readOnlyDetail
              backTo="/reviewer/history"
            />
          ))
        )}
      </section>
    </div>
  );
}

export default ReviewerHistoryPage;
