import { apiClient } from "../../constant/common";

export const fetchTasksByReviewerId = async (reviewerId) => {
  const response = await apiClient().get(`/api/tasks/reviewer/${reviewerId}`);
  return response.data?.data || response.data || [];
};

export const fetchTaskById = async (taskId) => {
  const response = await apiClient().get(`/api/tasks/${taskId}`);
  return response.data?.data || response.data || null;
};

export const fetchPendingAnnotationsByProject = async (
  projectId,
  page = 0,
  size = 500,
  sortBy = "annotatedAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/api/reviews/projects/${projectId}/pending`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  const payload = response.data?.data || response.data || {};
  return payload.content || [];
};
