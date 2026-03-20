import { apiClient } from "../../constant/common";

const ANNOTATOR_TASKS_BASE = "/api/annotator-tasks";

const TASK_SCOPE_ENDPOINTS = {
  all: "/my-tasks",
  todo: "/my-tasks/todo",
  completed: "/my-tasks/completed",
  overdue: "/my-tasks/overdue",
};

const resolveTaskScopeEndpoint = (scope = "all") => {
  const normalizedScope = String(scope || "all").trim().toLowerCase();
  return TASK_SCOPE_ENDPOINTS[normalizedScope] || TASK_SCOPE_ENDPOINTS.all;
};

export const fetchMyTasks = async (scope = "all") => {
  const endpoint = resolveTaskScopeEndpoint(scope);
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}${endpoint}`);
  return response.data?.data || [];
};

export const fetchMyTasksByStatus = async (status) => {
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}/my-tasks`, {
    params: { status },
  });
  return response.data?.data || [];
};

export const fetchTaskById = async (taskId) => {
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}/${taskId}`);
  return response.data?.data || null;
};

export const startAnnotatorTask = async (taskId) => {
  const response = await apiClient().put(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/start`,
    {},
  );
  return response.data?.data || null;
};

export const submitAnnotatorTask = async (taskId) => {
  const response = await apiClient().put(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/submit`,
    {},
  );
  return response.data?.data || null;
};

export const saveAnnotationToProject = async (
  projectId,
  dataItemId,
  resultData,
  timeSpentSeconds = 0,
  annotatorTaskId,
) => {
  const payload = {
    dataItemId,
    resultData: resultData ?? {},
    timeSpentSeconds:
      Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
        ? Number(timeSpentSeconds)
        : 0,
    annotatorTaskId:
      Number.isFinite(Number(annotatorTaskId)) && Number(annotatorTaskId) > 0
        ? Number(annotatorTaskId)
        : annotatorTaskId,
  };
  const response = await apiClient().post(
    `/api/annotations/projects/${projectId}`,
    payload,
  );
  return response.data?.data || null;
};

export const updateAnnotationInProject = async (
  projectId,
  annotationId,
  dataItemId,
  resultData,
  timeSpentSeconds = 0,
  annotatorTaskId,
) => {
  const payload = {
    dataItemId,
    resultData: resultData ?? {},
    timeSpentSeconds:
      Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
        ? Number(timeSpentSeconds)
        : 0,
    annotatorTaskId:
      Number.isFinite(Number(annotatorTaskId)) && Number(annotatorTaskId) > 0
        ? Number(annotatorTaskId)
        : annotatorTaskId,
  };
  const response = await apiClient().put(
    `/api/annotations/projects/${projectId}/${annotationId}`,
    payload,
  );
  return response.data?.data || null;
};

export const fetchRejectedAnnotationsForTask = async (taskId) => {
  const response = await apiClient().get(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/rejected-annotations`,
  );
  return response.data?.data || [];
};

export const createLabelWhileAnnotating = async (
  projectId,
  taskId,
  labelName,
) => {
  const payload = {
    labelName: String(labelName || "").trim(),
  };
  const response = await apiClient().post(
    `/labels/projects/${projectId}/tasks/${taskId}`,
    payload,
  );
  return response.data?.data || null;
};

export const fetchMyAnnotationsByProject = async (
  projectId,
  page = 0,
  size = 20,
  sortBy = "createdAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/api/annotations/projects/${projectId}/my-annotations`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  return response.data?.data || [];
};

export const fetchMyAnnotationsByTask = async (
  taskId,
  page = 0,
  size = 20,
  sortBy = "createdAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/api/annotations/tasks/${taskId}/my-annotations`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  return response.data?.data || [];
};
