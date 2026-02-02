import { apiClient } from "../../constant/common";

export const fetchProjects = async () => {
  const response = await apiClient().get("/projects");
  return response.data?.data || response.data;
};

export const createProject = async (payload) => {
  const response = await apiClient().post("/projects", payload);
  return response.data?.data || response.data;
};

export const createLabelSchema = async (projectId, payload) => {
  const response = await apiClient().post(
    `/projects/${projectId}/label-schemas`,
    payload,
  );
  return response.data?.data || response.data;
};

export const createLabel = async (schemaId, payload) => {
  const response = await apiClient().post(
    `/label-schemas/${schemaId}/labels`,
    payload,
  );
  return response.data?.data || response.data;
};

export const createGuideline = async (projectId, payload) => {
  const response = await apiClient().post(
    `/projects/${projectId}/guidelines`,
    payload,
  );
  return response.data?.data || response.data;
};

export const createDataset = async (projectId, formData) => {
  const response = await apiClient().post(
    `/projects/${projectId}/datasets`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data?.data || response.data;
};
