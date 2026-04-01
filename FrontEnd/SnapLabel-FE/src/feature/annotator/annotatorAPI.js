import { apiClient } from "../../constant/common";

const ANNOTATOR_TASKS_BASE = "/annotator-tasks";

const TASK_SCOPE_ENDPOINTS = {
  all: "/my-tasks",
  todo: "/my-tasks/todo",
  completed: "/my-tasks/completed",
  overdue: "/my-tasks/overdue",
};

// Chuẩn hóa scope và ánh xạ sang endpoint tương ứng cho API task.
const resolveTaskScopeEndpoint = (scope = "all") => {
  const normalizedScope = String(scope || "all").trim().toLowerCase();
  return TASK_SCOPE_ENDPOINTS[normalizedScope] || TASK_SCOPE_ENDPOINTS.all;
};

// Lấy danh sách task của annotator theo phạm vi (all/todo/completed/overdue).
export const fetchMyTasks = async (scope = "all") => {
  const endpoint = resolveTaskScopeEndpoint(scope);
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}${endpoint}`);
  return response.data?.data || [];
};

// Lấy danh sách task theo status backend trả về.
export const fetchMyTasksByStatus = async (status) => {
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}/my-tasks`, {
    params: { status },
  });
  return response.data?.data || [];
};

// Lấy chi tiết một task theo ID.
export const fetchTaskById = async (taskId) => {
  const response = await apiClient().get(`${ANNOTATOR_TASKS_BASE}/${taskId}`);
  return response.data?.data || null;
};

// Chuyển task sang trạng thái đang làm (IN_PROGRESS).
export const startAnnotatorTask = async (taskId) => {
  const response = await apiClient().put(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/start`,
    {},
  );
  return response.data?.data || null;
};

// Gửi nộp task hiện tại để reviewer xử lý tiếp.
export const submitAnnotatorTask = async (taskId) => {
  const response = await apiClient().put(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/submit`,
    {},
  );
  return response.data?.data || null;
};

// Tạo annotation mới trong project cho một data item.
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
    `/annotations/projects/${projectId}`,
    payload,
  );
  return response.data?.data || null;
};

// Cập nhật annotation đã tồn tại trong project.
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
    `/annotations/projects/${projectId}/${annotationId}`,
    payload,
  );
  return response.data?.data || null;
};

// Lấy danh sách annotation bị reject theo task để annotator sửa lại.
export const fetchRejectedAnnotationsForTask = async (taskId) => {
  const response = await apiClient().get(
    `${ANNOTATOR_TASKS_BASE}/${taskId}/rejected-annotations`,
  );
  return response.data?.data || [];
};

// Tạo nhanh label mới ngay trong lúc annotate.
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

// Lấy tất cả annotation của tôi theo project (có phân trang).
export const fetchMyAnnotationsByProject = async (
  projectId,
  page = 0,
  size = 20,
  sortBy = "createdAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/annotations/projects/${projectId}/my-annotations`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  return response.data?.data || [];
};

// Lấy tất cả annotation của tôi theo task (có phân trang).
export const fetchMyAnnotationsByTask = async (
  taskId,
  page = 0,
  size = 20,
  sortBy = "createdAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/annotations/tasks/${taskId}/my-annotations`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  return response.data?.data || [];
};
