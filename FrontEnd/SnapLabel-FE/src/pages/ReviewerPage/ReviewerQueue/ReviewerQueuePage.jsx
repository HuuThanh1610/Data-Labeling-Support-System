import { Client } from "@stomp/stompjs";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  addReviewerNotification,
  fetchReviewerTasksRequest,
} from "../../../feature/reviewer/reviewerSlice";
import { resolveWebSocketURL } from "../../../constant/common";
import QueueHeader from "./components/QueueHeader";
import QueueSearch from "./components/QueueSearch";
import QueueTaskCard from "./components/QueueTaskCard";

const SKELETON_TASK_COUNT = 3;
const REVIEW_QUEUE_REFRESH_TOPIC = "/topic/review-tasks/refresh";
const PROJECT_TASK_REFRESH_EVENT = "PROJECT_TASK_REFRESH_REQUIRED";
const ANNOTATOR_SUBMITTED_REASON = "ANNOTATOR_TASK_SUBMITTED";
const SOCKET_RECONNECT_DELAY_MS = 5000;
const SOCKET_REFRESH_DEBOUNCE_MS = 200;
const HIGHLIGHT_DURATION_MS = 5000;

const parseSocketPayload = (rawBody) => {
  if (!rawBody) return null;
  try {
    return JSON.parse(rawBody);
  } catch {
    return null;
  }
};

const toRawStatus = (status) => String(status || "").trim().toUpperCase();
const toTaskId = (task) => String(task?.id ?? "");
const toPendingCount = (task) => {
  const parsed = Number(task?.pendingAnnotations);
  return Number.isFinite(parsed) ? parsed : 0;
};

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
  const rawStatus = String(task.status || "").toUpperCase();
  const rawAnnotatorTaskStatus = String(task.annotatorTaskStatus || "").toUpperCase();
  const totalCount = toCount(task.totalAnnotations);
  const reviewedCount = toCount(task.reviewedAnnotations);
  const needReviewCount = toCount(task.pendingAnnotations);
  const approvedCount = toCount(task.approvedAnnotations);
  const rejectedCount = toCount(task.rejectedAnnotations);
  const status = normalizeTaskStatus(rawStatus);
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
    rawStatus,
    rawAnnotatorTaskStatus,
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
  const location = useLocation();
  const navigate = useNavigate();
  const { reviewerTasks, reviewerTasksLoading, reviewerTasksError } =
    useSelector((state) => state.reviewer);
  const refreshDebounceRef = useRef(null);
  const previousTasksRef = useRef([]);
  const hasBootstrappedTasksRef = useRef(false);
  const pendingSocketSubmitRefreshRef = useRef(false);

  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [highlightTaskId, setHighlightTaskId] = useState(null);

  useEffect(() => {
    dispatch(fetchReviewerTasksRequest());
  }, [dispatch]);

  useEffect(() => {
    const socketEndpoint = resolveWebSocketURL("/ws");
    const scheduleSilentRefresh = () => {
      if (refreshDebounceRef.current) return;
      refreshDebounceRef.current = setTimeout(() => {
        dispatch(fetchReviewerTasksRequest({ silent: true }));
        refreshDebounceRef.current = null;
      }, SOCKET_REFRESH_DEBOUNCE_MS);
    };

    const client = new Client({
      brokerURL: socketEndpoint,
      reconnectDelay: SOCKET_RECONNECT_DELAY_MS,
      onConnect: () => {
        client.subscribe(REVIEW_QUEUE_REFRESH_TOPIC, (message) => {
          const payload = parseSocketPayload(message?.body);
          const eventType = String(payload?.type || "").toUpperCase();
          const reason = String(payload?.reason || "").toUpperCase();

          if (
            eventType === PROJECT_TASK_REFRESH_EVENT &&
            reason === ANNOTATOR_SUBMITTED_REASON
          ) {
            pendingSocketSubmitRefreshRef.current = true;
            scheduleSilentRefresh();
          }
        });
      },
    });

    client.activate();

    return () => {
      if (refreshDebounceRef.current) {
        clearTimeout(refreshDebounceRef.current);
        refreshDebounceRef.current = null;
      }
      client.deactivate();
    };
  }, [dispatch]);

  useEffect(() => {
    const currentTasks = Array.isArray(reviewerTasks) ? reviewerTasks : [];

    if (!hasBootstrappedTasksRef.current) {
      hasBootstrappedTasksRef.current = true;
      previousTasksRef.current = currentTasks;
      pendingSocketSubmitRefreshRef.current = false;
      return;
    }

    if (pendingSocketSubmitRefreshRef.current) {
      const previousTasks = previousTasksRef.current || [];
      const previousTaskMap = new Map(
        previousTasks
          .map((task) => [toTaskId(task), task])
          .filter(([taskId]) => Boolean(taskId)),
      );

      const newSubmissionTasks = [];
      const resubmissionTasks = [];

      currentTasks.forEach((task) => {
        const taskId = toTaskId(task);
        if (!taskId) return;

        const currentStatus = toRawStatus(task.status);
        const previousTask = previousTaskMap.get(taskId);

        if (!previousTask) {
          if (currentStatus === "PENDING_REVIEW") {
            newSubmissionTasks.push(task);
          }
          return;
        }

        const previousStatus = toRawStatus(previousTask.status);
        const previousPendingCount = toPendingCount(previousTask);
        const currentPendingCount = toPendingCount(task);
        const movedBackToPending =
          previousStatus !== "PENDING_REVIEW" &&
          currentStatus === "PENDING_REVIEW";
        const pendingCountChanged =
          previousStatus === "PENDING_REVIEW" &&
          currentStatus === "PENDING_REVIEW" &&
          currentPendingCount !== previousPendingCount;

        if (movedBackToPending || pendingCountChanged) {
          resubmissionTasks.push(task);
        }
      });

      newSubmissionTasks.forEach((task) => {
        const focusReviewTaskId = task?.id ?? null;
        if (!focusReviewTaskId) return;
        dispatch(
          addReviewerNotification({
            title: "Annotator vua nop task moi",
            detail: `${task?.projectName || "Mot project"} vua co task moi cho ban review.`,
            route: "/reviewer/queue",
            focusReviewTaskId,
          }),
        );
      });

      resubmissionTasks.forEach((task) => {
        const focusReviewTaskId = task?.id ?? null;
        if (!focusReviewTaskId) return;
        dispatch(
          addReviewerNotification({
            title: "Annotator vua nop lai task",
            detail: `${task?.projectName || "Mot project"} da duoc nop lai sau khi chinh sua.`,
            route: "/reviewer/re-review",
            focusReviewTaskId,
          }),
        );
      });

      pendingSocketSubmitRefreshRef.current = false;
    }

    previousTasksRef.current = currentTasks;
  }, [dispatch, reviewerTasks]);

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
      const matchStatus =
        filterStatus === "all" ||
        String(task.status) === String(filterStatus);
      const matchSearch =
        task.projectName.toLowerCase().includes(query) ||
        task.annotatorNamesText.toLowerCase().includes(query);
      return matchStatus && matchSearch;
    });
  }, [filterStatus, search, sortedTasks]);

  useEffect(() => {
    const focusReviewTaskId = location.state?.focusReviewTaskId;
    if (!focusReviewTaskId) return;

    setFilterStatus("all");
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
      `review-task-card-${highlightTaskId}`,
    );
    if (!cardElement) return;

    const timer = setTimeout(() => {
      cardElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);

    return () => clearTimeout(timer);
  }, [filtered.length, highlightTaskId, reviewerTasksLoading]);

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
        {filtered.map((task) => {
          const cardTaskId = String(task.reviewTaskId ?? task.id ?? "");
          return (
            <QueueTaskCard
              key={task.id}
              task={task}
              isHighlighted={Boolean(cardTaskId) && cardTaskId === highlightTaskId}
              cardId={cardTaskId ? `review-task-card-${cardTaskId}` : ""}
            />
          );
        })}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
