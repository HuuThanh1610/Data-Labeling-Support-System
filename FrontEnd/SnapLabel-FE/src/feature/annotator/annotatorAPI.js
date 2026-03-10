import { apiClient } from "../../constant/common";

export const fetchTasksByAnnotatorId = async (annotatorId) => {
  const response = await apiClient().get(`/api/tasks/annotator/${annotatorId}`);
  return response.data?.data || [];
};

export const fetchTaskById = async (taskId) => {
  const response = await apiClient().get(`/api/tasks/${taskId}`);
  return response.data?.data || null;
};

export const updateTaskStatus = async (taskId, status, dueDate = null) => {
  const response = await apiClient().put(`/api/tasks/${taskId}`, {
    status,
    dueDate,
  });
  return response.data?.data || null;
};

export const saveAnnotationToProject = async (
  projectId,
  dataItemId,
  resultData,
  timeSpentSeconds = 0,
) => {
  const payload = {
    dataItemId,
    resultData: resultData ?? {},
    timeSpentSeconds:
      Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
        ? Number(timeSpentSeconds)
        : 0,
  };
  const response = await apiClient().post(
    `/api/annotations/projects/${projectId}`,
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
