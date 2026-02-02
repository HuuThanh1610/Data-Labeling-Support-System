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

// Manager: fetch assignable users (annotator + reviewer)
export const fetchAssignableUsers = async () => {
  const response = await apiClient().get("/manager/users");
  return response.data?.data || response.data;
};

export const fetchProjectById = async (projectId) => {
  const response = await apiClient().get(`/projects/${projectId}`);
  return response.data?.data || response.data;
};

export const fetchLabelSchemasByProject = async (projectId) => {
  const response = await apiClient().get(`/projects/${projectId}/label-schemas`);
  return response.data?.data || response.data;
};

export const fetchLabelsBySchema = async (schemaId) => {
  const response = await apiClient().get(`/label-schemas/${schemaId}/labels`);
  return response.data?.data || response.data;
};

export const fetchDatasetsByProject = async (projectId) => {
  const response = await apiClient().get(`/projects/${projectId}/datasets`);
  return response.data?.data || response.data;
};

export const fetchGuidelinesByProject = async (projectId) => {
  const response = await apiClient().get(`/projects/${projectId}/guidelines`);
  return response.data?.data || response.data;
};

export const fetchDataItems = async (projectId, datasetId) => {
  const response = await apiClient().get(
    `/projects/${projectId}/datasets/${datasetId}/items`,
  );
  return response.data?.data || response.data;
};
