import { apiClient } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

const REVIEW_TASK_TODO_ENDPOINT = "/api/review-tasks/my-tasks/todo";

const REVIEW_TASK_SCOPE_ENDPOINTS = {
  todo: REVIEW_TASK_TODO_ENDPOINT,
  rereview: "/api/review-tasks/my-tasks/waiting-review",
  completed: "/api/review-tasks/my-tasks/completed",
  overdue: "/api/review-tasks/my-tasks/overdue",
};

const normalizeScope = (scope = "todo") => {
  const normalized = String(scope || "todo").trim().toLowerCase();
  return REVIEW_TASK_SCOPE_ENDPOINTS[normalized] ? normalized : "todo";
};

const extractData = (response) => response.data?.data || response.data || [];
const getStatusCode = (error) => error?.response?.status ?? null;
const toRawStatus = (task) => String(task?.status || "").trim().toUpperCase();
const toAnnotatorTaskStatus = (task) =>
  String(task?.annotatorTaskStatus || "").trim().toUpperCase();
const mapQueueStatus = (tasks, queueStatus) =>
  (tasks || []).map((task) => ({ ...task, queueStatus }));
const filterByRawStatus = (tasks, expectedStatus) =>
  (tasks || []).filter((task) => toRawStatus(task) === expectedStatus);
const filterByAnyRawStatus = (tasks, expectedStatuses = []) => {
  const lookup = new Set((expectedStatuses || []).map((status) => String(status || "").toUpperCase()));
  return (tasks || []).filter((task) => lookup.has(toRawStatus(task)));
};

const isQueueNewSubmissionTask = (task) => {
  const annotatorTaskStatus = toAnnotatorTaskStatus(task);
  return annotatorTaskStatus === "SUBMITTED";
};

const isRereviewTask = (task) => {
  const rawReviewTaskStatus = toRawStatus(task);
  if (rawReviewTaskStatus === "WAITING_RELABEL_RESULT") return true;

  const annotatorTaskStatus = toAnnotatorTaskStatus(task);

  return (
    annotatorTaskStatus === "RELABEL_SUBMITTED" &&
    (rawReviewTaskStatus === "PENDING_REVIEW" ||
      rawReviewTaskStatus === "IN_PROGRESS" ||
      rawReviewTaskStatus === "ASSIGNED")
  );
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

  try {
    const requestClient =
      normalizedScope === "todo"
        ? client
        : safeClient;
    const endpoint = REVIEW_TASK_SCOPE_ENDPOINTS[normalizedScope];
    const response = await requestClient.get(
      endpoint,
    );
    const tasks = extractData(response);

    if (normalizedScope === "todo") {
      // Backend todo includes both pending_review and in_progress.
      return mapQueueStatus(
        filterByAnyRawStatus(tasks, ["PENDING_REVIEW", "IN_PROGRESS"]).filter(
          isQueueNewSubmissionTask,
        ),
        "todo",
      );
    }
    if (normalizedScope === "rereview") {
      return mapQueueStatus(
        (tasks || []).filter(isRereviewTask),
        "rereview",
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

export const requestReviewTaskRelabel = async (taskId) => {
  const response = await apiClient().put(`/api/review-tasks/${taskId}/request-relabel`, {});
  return response.data?.data || response.data || null;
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

export const updateReviewDecision = async (
  reviewId,
  {
    annotationId,
    status,
    comment = "",
    errorTypeIds = [],
    reviewTaskId,
  },
) => {
  const response = await apiClient().put(`/api/reviews/${reviewId}`, {
    annotationId,
    status,
    comment,
    errorTypeIds,
    reviewTaskId,
  });
  return response.data?.data || response.data || null;
};
