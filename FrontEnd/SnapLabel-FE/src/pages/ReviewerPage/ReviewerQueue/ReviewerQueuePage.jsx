import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReviewerTasksRequest } from "../../../feature/reviewer/reviewerSlice";
import QueueHeader from "./components/QueueHeader";
import QueueSearch from "./components/QueueSearch";
import QueueTaskCard from "./components/QueueTaskCard";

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
        (filterStatus === "overdue" && task.isOverdue) ||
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
    () => ({
      total: filtered.reduce((sum, item) => sum + toCount(item.totalCount), 0),
      submitted: filtered.reduce(
        (sum, item) => sum + toCount(item.needReviewCount),
        0,
      ),
      approved: filtered.reduce(
        (sum, item) => sum + toCount(item.approvedCount),
        0,
      ),
      rejected: filtered.reduce(
        (sum, item) => sum + toCount(item.rejectedCount),
        0,
      ),
    }),
    [filtered],
  );

  if (reviewerTasksLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500" />
      </div>
    );
  }

  if (reviewerTasksError) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{reviewerTasksError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <QueueHeader stats={headerStats} />
      <QueueSearch
        search={search}
        onSearch={setSearch}
        statusFilter={filterStatus}
        onStatusFilterChange={setFilterStatus}
      />

      <div className="space-y-3">
        {filtered.length === 0 && (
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
