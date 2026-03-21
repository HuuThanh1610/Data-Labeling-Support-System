import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { fetchReviewTasksByScope } from "../../feature/reviewer/reviewerAPI";
import useRealtimeRefresh from "../../hooks/useRealtimeRefresh";
import QueueTaskCard from "./ReviewerQueue/components/QueueTaskCard";

const REVIEW_TASK_REFRESH_TOPIC = "/topic/review-tasks/refresh";
const HIGHLIGHT_DURATION_MS = 5000;

const toRawStatus = (status) => String(status || "").trim().toUpperCase();
const toAnnotatorTaskStatus = (status) =>
  String(status || "").trim().toUpperCase();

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
  const raw = toRawStatus(status);
  if (raw === "WAITING_RELABEL_RESULT") return "waiting_relabel";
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

const isRereviewTask = (task) => {
  const rawReviewTaskStatus = toRawStatus(task?.status);
  if (rawReviewTaskStatus === "WAITING_RELABEL_RESULT") return true;

  const annotatorTaskStatus = toAnnotatorTaskStatus(task?.annotatorTaskStatus);
  return (
    annotatorTaskStatus === "RELABEL_SUBMITTED" &&
    (rawReviewTaskStatus === "PENDING_REVIEW" ||
      rawReviewTaskStatus === "IN_PROGRESS" ||
      rawReviewTaskStatus === "ASSIGNED")
  );
};

const mapReviewTask = (task) => {
  const rawStatus = toRawStatus(task?.status);
  const rawAnnotatorTaskStatus = toAnnotatorTaskStatus(task?.annotatorTaskStatus);
  const totalCount = toCount(task?.totalAnnotations);
  const reviewedCount = toCount(task?.reviewedAnnotations);
  const needReviewCount = toCount(task?.pendingAnnotations);
  const approvedCount = toCount(task?.approvedAnnotations);
  const rejectedCount = toCount(task?.rejectedAnnotations);
  const status = normalizeTaskStatus(rawStatus);
  const assignedDate = task?.assignedDate || null;
  const dueDate = task?.dueDate || null;
  const progressFromApi = toPercent(task?.progress);
  const progressPercent =
    progressFromApi !== null
      ? progressFromApi
      : totalCount > 0
        ? (reviewedCount / totalCount) * 100
        : 0;
  const isOverdue = resolveOverdue(status, dueDate, task?.isOverdue);

  return {
    id: task?.id,
    reviewTaskId: task?.id ?? null,
    annotatorTaskId: task?.annotatorTaskId ?? null,
    projectId: task?.projectId ?? null,
    projectName: task?.projectName || "N/A",
    annotatorNamesText: task?.annotatorName || "N/A",
    totalCount,
    reviewedCount,
    needReviewCount,
    approvedCount,
    rejectedCount,
    progressPercent,
    status,
    rawStatus,
    rawAnnotatorTaskStatus,
    assignedDate,
    dueDate,
    submittedAt: assignedDate ? String(assignedDate).split("T")[0] : "-",
    dueAt: dueDate ? String(dueDate).split("T")[0] : "-",
    isOverdue,
    latestTimestamp: assignedDate ? new Date(assignedDate).getTime() : 0,
  };
};

function ReviewerRereviewPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [highlightTaskId, setHighlightTaskId] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchReviewTasksByScope("rereview");
      const mapped = (Array.isArray(response) ? response : [])
        .filter(isRereviewTask)
        .map(mapReviewTask);
      setTasks(mapped);
    } catch (apiError) {
      setError(
        apiError?.response?.data?.message ||
          apiError?.message ||
          "Failed to load re-review tasks",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    loadTasks();
  }, [loadTasks, user?.id]);

  useRealtimeRefresh({
    enabled: Boolean(user?.id),
    topics: [REVIEW_TASK_REFRESH_TOPIC],
    debounceMs: 700,
    onRefresh: ({ payload }) => {
      if (payload && payload.reloadReviewTasks === false) return;
      loadTasks();
    },
  });

  const sortedTasks = useMemo(() => {
    const items = [...tasks];
    items.sort((a, b) => {
      if (a.status === "waiting_relabel" && b.status !== "waiting_relabel") {
        return -1;
      }
      if (a.status !== "waiting_relabel" && b.status === "waiting_relabel") {
        return 1;
      }
      if (b.needReviewCount !== a.needReviewCount) {
        return b.needReviewCount - a.needReviewCount;
      }
      return b.latestTimestamp - a.latestTimestamp;
    });
    return items;
  }, [tasks]);

  const normalizedQuery = search.trim().toLowerCase();
  const filteredTasks = useMemo(
    () =>
      sortedTasks.filter((task) => {
        if (statusFilter !== "all" && task.status !== statusFilter) {
          return false;
        }
        if (!normalizedQuery) return true;
        return (
          String(task.projectName || "").toLowerCase().includes(normalizedQuery) ||
          String(task.annotatorNamesText || "")
            .toLowerCase()
            .includes(normalizedQuery)
        );
      }),
    [normalizedQuery, sortedTasks, statusFilter],
  );

  useEffect(() => {
    const focusReviewTaskId = location.state?.focusReviewTaskId;
    if (!focusReviewTaskId) return;

    setStatusFilter("all");
    setSearch("");
    setHighlightTaskId(String(focusReviewTaskId));

    const nextState = { ...(location.state || {}) };
    delete nextState.focusReviewTaskId;
    delete nextState.notificationId;
    navigate(location.pathname, {
      replace: true,
      state: Object.keys(nextState).length > 0 ? nextState : null,
    });

    const timer = setTimeout(() => {
      setHighlightTaskId(null);
    }, HIGHLIGHT_DURATION_MS);

    return () => clearTimeout(timer);
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!highlightTaskId) return;

    const cardElement = document.getElementById(
      `review-rereview-task-card-${highlightTaskId}`,
    );
    if (!cardElement) return;

    const timer = setTimeout(() => {
      cardElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);

    return () => clearTimeout(timer);
  }, [filteredTasks.length, highlightTaskId, loading]);

  const stats = useMemo(
    () => ({
      total: filteredTasks.length,
      waitingRelabel: filteredTasks.filter((item) => item.status === "waiting_relabel")
        .length,
      pending: filteredTasks.filter((item) => item.status === "pending").length,
      inProgress: filteredTasks.filter((item) => item.status === "in_progress").length,
    }),
    [filteredTasks],
  );

  if (loading && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500" />
      </div>
    );
  }

  if (error && tasks.length === 0) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between gap-4 flex-col xl:flex-row">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">Re-review Queue</h1>
            <p className="text-slate-500 text-sm">
              Tasks in relabel workflow and resubmissions waiting for your re-review.
            </p>
          </div>

          <div className="flex gap-2 text-center flex-wrap xl:justify-end">
            <div className="px-3 py-2 rounded-lg min-w-20 bg-slate-50 text-slate-800">
              <div className="text-lg font-bold">{stats.total}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Total</div>
            </div>
            <div className="px-3 py-2 rounded-lg min-w-20 bg-amber-50 text-amber-700">
              <div className="text-lg font-bold">{stats.waitingRelabel}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Waiting relabel</div>
            </div>
            <div className="px-3 py-2 rounded-lg min-w-20 bg-sky-50 text-sky-700">
              <div className="text-lg font-bold">{stats.pending}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Need re-review</div>
            </div>
            <div className="px-3 py-2 rounded-lg min-w-20 bg-violet-50 text-violet-700">
              <div className="text-lg font-bold">{stats.inProgress}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">In progress</div>
            </div>
          </div>
        </div>
      </div>

      {loading && tasks.length > 0 && (
        <p className="text-xs text-slate-400 px-1">Refreshing task data...</p>
      )}
      {error && tasks.length > 0 && (
        <p className="text-xs text-rose-500 px-1">{error}</p>
      )}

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
            className="md:w-56 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
          >
            <option value="all">All status</option>
            <option value="waiting_relabel">Waiting relabel result</option>
            <option value="pending">Need re-review</option>
            <option value="in_progress">In progress</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filteredTasks.map((task) => (
          <QueueTaskCard
            key={task.id}
            task={task}
            backTo="/reviewer/re-review"
            isHighlighted={String(task.reviewTaskId ?? task.id) === highlightTaskId}
            cardId={`review-rereview-task-card-${task.reviewTaskId ?? task.id}`}
          />
        ))}

        {!loading && filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-100">
            <div className="text-5xl mb-3">Re</div>
            <p className="text-slate-500">No re-review tasks found.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReviewerRereviewPage;
