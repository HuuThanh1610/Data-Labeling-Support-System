import { apiClient } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

const REVIEW_TASK_SCOPE_ENDPOINTS = {
  pending: "/api/review-tasks/my-tasks/waiting-review",
  todo: "/api/review-tasks/my-tasks/todo",
  in_progress: "/api/review-tasks/my-tasks/todo",
  completed: "/api/review-tasks/my-tasks/completed",
  overdue: "/api/review-tasks/my-tasks/overdue",
};

const normalizeScope = (scope = "todo") => {
  const normalized = String(scope || "todo").trim().toLowerCase();
  if (normalized === "all") return "all";
  if (normalized === "waiting-review") return "pending";
  if (normalized === "assigned") return "pending";
  return REVIEW_TASK_SCOPE_ENDPOINTS[normalized] ? normalized : "todo";
};

const extractData = (response) => response.data?.data || response.data || [];
const getStatusCode = (error) => error?.response?.status ?? null;
const toRawStatus = (task) => String(task?.status || "").trim().toUpperCase();
const mapQueueStatus = (tasks, queueStatus) =>
  (tasks || []).map((task) => ({ ...task, queueStatus }));
const filterByRawStatus = (tasks, expectedStatus) =>
  (tasks || []).filter((task) => toRawStatus(task) === expectedStatus);

const mergeByTaskId = (...taskGroups) => {
  const taskMap = new Map();
  taskGroups.forEach((group) => {
    (group || []).forEach((task) => {
      if (!task?.id) return;
      taskMap.set(String(task.id), task);
    });
  });
  return Array.from(taskMap.values());
};

const createSafeAuthClient = () => {
  const client = apiClient(false);
  const token = getCookie("token");
  if (token) {
    client.defaults.headers.common.Authorization = `Bearer ${token}`;
  }
  return client;
};

export const fetchReviewTasksByScope = async (scope = "todo") => {
  const client = apiClient();
  const safeClient = createSafeAuthClient();
  const normalizedScope = normalizeScope(scope);

  if (normalizedScope === "all") {
    const [waitingResult, todoResult, overdueResult, completedResult] =
      await Promise.allSettled([
        client.get(REVIEW_TASK_SCOPE_ENDPOINTS.pending),
        client.get(REVIEW_TASK_SCOPE_ENDPOINTS.todo),
        safeClient.get(REVIEW_TASK_SCOPE_ENDPOINTS.overdue),
        safeClient.get(REVIEW_TASK_SCOPE_ENDPOINTS.completed),
      ]);

    const waitingTasks =
      waitingResult.status === "fulfilled"
        ? mapQueueStatus(
            filterByRawStatus(extractData(waitingResult.value), "ASSIGNED"),
            "pending",
          )
        : [];
    const inProgressTasks =
      todoResult.status === "fulfilled"
        ? mapQueueStatus(
            filterByRawStatus(extractData(todoResult.value), "IN_PROGRESS"),
            "in_progress",
          )
        : [];
    const overdueTasks =
      overdueResult.status === "fulfilled"
        ? mapQueueStatus(extractData(overdueResult.value), "overdue")
        : [];
    const completedTasks =
      completedResult.status === "fulfilled"
        ? mapQueueStatus(
            filterByRawStatus(extractData(completedResult.value), "COMPLETED"),
            "completed",
          )
        : [];

    // Last group wins on duplicated IDs.
    const merged = mergeByTaskId(
      waitingTasks,
      inProgressTasks,
      overdueTasks,
      completedTasks,
    );
    if (merged.length > 0) {
      return merged;
    }

    // If everything failed, surface the most useful error (prefer waiting/todo).
    if (waitingResult.status === "rejected") throw waitingResult.reason;
    if (todoResult.status === "rejected") throw todoResult.reason;
    if (overdueResult.status === "rejected") throw overdueResult.reason;
    if (completedResult.status === "rejected") throw completedResult.reason;

    return merged;
  }

  try {
    const requestClient =
      normalizedScope === "pending" ||
      normalizedScope === "todo" ||
      normalizedScope === "in_progress"
        ? client
        : safeClient;
    const response = await requestClient.get(
      REVIEW_TASK_SCOPE_ENDPOINTS[normalizedScope],
    );
    const tasks = extractData(response);

    if (normalizedScope === "pending") {
      return mapQueueStatus(filterByRawStatus(tasks, "ASSIGNED"), "pending");
    }
    if (normalizedScope === "todo" || normalizedScope === "in_progress") {
      return mapQueueStatus(
        filterByRawStatus(tasks, "IN_PROGRESS"),
        "in_progress",
      );
    }
    if (normalizedScope === "completed") {
      return mapQueueStatus(
        filterByRawStatus(tasks, "COMPLETED"),
        "completed",
      );
    }
    if (normalizedScope === "overdue") {
      return mapQueueStatus(tasks, "overdue");
    }

    return tasks;
  } catch (error) {
    const statusCode = getStatusCode(error);
    // Temporary compatibility while backend endpoints are being rolled out.
    if (
      (normalizedScope === "completed" || normalizedScope === "overdue") &&
      (statusCode === 403 || statusCode === 404)
    ) {
      return [];
    }
    throw error;
  }
};

export const fetchSubmittedAnnotations = async () => {
  const response = await apiClient().get("/api/annotations/submitted-tasks");
  return response.data?.data || response.data || [];
};

export const fetchAnnotationById = async (annotationId) => {
  const response = await apiClient().get(`/api/annotations/${annotationId}`);
  return response.data?.data || response.data || null;
};

export const fetchReviewTaskAnnotations = async (taskId) => {
  const response = await apiClient().get(`/api/review-tasks/${taskId}/annotations`);
  return response.data?.data || response.data || [];
};

export const fetchReviewTaskById = async (taskId) => {
  const response = await apiClient().get(`/api/review-tasks/${taskId}`);
  return response.data?.data || response.data || null;
};

export const startReviewTask = async (taskId) => {
  const response = await apiClient().put(`/api/review-tasks/${taskId}/start`, {});
  return response.data?.data || response.data || null;
};

export const completeReviewTask = async (taskId) => {
  const response = await apiClient().put(`/api/review-tasks/${taskId}/complete`, {});
  return response.data?.data || response.data || null;
};

export const fetchTaskDataItems = async (
  taskId,
  page = 0,
  size = 20,
  sortBy = "id",
  sortDir = "ASC",
) => {
  const response = await apiClient().get(`/api/annotations/tasks/${taskId}/data-items`, {
    params: { page, size, sortBy, sortDir },
  });
  return response.data?.data || response.data || {};
};

export const fetchErrorTypes = async () => {
  const response = await createSafeAuthClient().get("/api/error-types");
  return response.data?.data || response.data || [];
};

export const submitReviewDecision = async ({
  annotationId,
  status,
  comment = "",
  errorTypeIds = [],
  reviewTaskId,
}) => {
  const response = await apiClient().post("/api/reviews", {
    annotationId,
    status,
    comment,
    errorTypeIds,
    reviewTaskId,
  });
  return response.data?.data || response.data || null;
};
