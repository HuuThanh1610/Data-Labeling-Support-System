import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReviewerTasksRequest } from "../../../feature/reviewer/reviewerSlice";
import QueueHeader from "./components/QueueHeader";
import QueueSearch from "./components/QueueSearch";
import QueueTaskCard from "./components/QueueTaskCard";

const SKELETON_TASK_COUNT = 3;

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return dateString.split("T")[0];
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
  if (raw === "ASSIGNED") return "pending";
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

function QueueTaskCardSkeleton() {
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

function ReviewerQueuePage() {
  const dispatch = useDispatch();
  const { reviewerTasks, reviewerTasksLoading, reviewerTasksError } =
    useSelector((state) => state.reviewer);

  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchReviewerTasksRequest({ scope: "all" }));
  }, [dispatch]);

  const reviewTasks = useMemo(
    () => (reviewerTasks || []).map(mapReviewTask),
    [reviewerTasks],
  );

  const sortedTasks = useMemo(() => {
    const items = [...reviewTasks];
    items.sort((a, b) => {
      if (b.needReviewCount !== a.needReviewCount) {
        return b.needReviewCount - a.needReviewCount;
      }
      return b.latestTimestamp - a.latestTimestamp;
    });
    return items;
  }, [reviewTasks]);

  const filtered = useMemo(() => {
    const query = search.toLowerCase();
    return sortedTasks.filter((task) => {
      const hasPending = toCount(task.needReviewCount) > 0;
      const matchStatus =
        filterStatus === "all" ||
        String(task.status) === String(filterStatus);
      const requiresPendingOnly =
        filterStatus === "pending" || filterStatus === "in_progress";
      const matchPendingRule =
        requiresPendingOnly ? hasPending : true;
      const matchSearch =
        task.projectName.toLowerCase().includes(query) ||
        task.annotatorNamesText.toLowerCase().includes(query);
      return matchStatus && matchPendingRule && matchSearch;
    });
  }, [filterStatus, search, sortedTasks]);

  const headerStats = useMemo(
    () => {
      const submitted = filtered.filter((item) => item.status === "pending").length;
      const inProgress = filtered.filter((item) => item.status === "in_progress").length;

      return {
        // Total queue tasks only (do not derive from approved/rejected counts).
        total: filtered.length,
        submitted,
        inProgress,
        approved: filtered.reduce(
          (sum, item) => sum + toCount(item.approvedCount),
          0,
        ),
        rejected: filtered.reduce(
          (sum, item) => sum + toCount(item.rejectedCount),
          0,
        ),
      };
    },
    [filtered],
  );
  const hasAnyTasks = reviewTasks.length > 0;

  if (reviewerTasksError && !hasAnyTasks) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{reviewerTasksError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <QueueHeader stats={headerStats} loading={reviewerTasksLoading && !hasAnyTasks} />
      {reviewerTasksLoading && hasAnyTasks && (
        <p className="text-xs text-slate-400 px-1">Refreshing task data...</p>
      )}
      {reviewerTasksError && hasAnyTasks && (
        <p className="text-xs text-rose-500 px-1">
          {reviewerTasksError}
        </p>
      )}
      <QueueSearch
        search={search}
        onSearch={setSearch}
        statusFilter={filterStatus}
        onStatusFilterChange={setFilterStatus}
      />

      <div className="space-y-3">
        {reviewerTasksLoading && !hasAnyTasks && (
          Array.from({ length: SKELETON_TASK_COUNT }).map((_, index) => (
            <QueueTaskCardSkeleton key={`queue-skeleton-${index}`} />
          ))
        )}
        {!reviewerTasksLoading && filtered.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-100">
            <div className="text-5xl mb-3">No Results</div>
            <p className="text-slate-500">No review tasks found.</p>
          </div>
        )}
        {filtered.map((task) => (
          <QueueTaskCard key={task.id} task={task} />
        ))}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
