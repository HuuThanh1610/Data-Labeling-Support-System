import { apiClient } from "../../constant/common";

export const fetchTasksByAnnotatorId = async (annotatorId) => {
  const response = await apiClient().get(`/api/tasks/annotator/${annotatorId}`);
  return response.data?.data || [];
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
