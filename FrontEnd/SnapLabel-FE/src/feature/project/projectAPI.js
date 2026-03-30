import { apiClient } from "../../constant/common";

const resolveEndDateParam = (endDate) => {
  if (!endDate) {
    throw new Error("endDate is required when attaching dataset to a project");
  }

  const parsed = new Date(endDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid endDate when attaching dataset to a project");
  }

  return parsed.toISOString();
};

export const fetchProjects = async () => {
  const response = await apiClient().get("/projects");
  return response.data?.data || response.data;
};

export const createProject = async (payload) => {
  const response = await apiClient().post("/projects", payload);
  return response.data?.data || response.data;
};

export const completeProjectSetup = async (payload) => {
  const response = await apiClient().post("/project-wizard/complete-setup", payload);
  return response.data?.data || response.data;
};

export const deleteProject = async (projectId) => {
  const response = await apiClient().delete(`/projects/${projectId}`);
  return response.data?.data || response.data;
};

export const updateProject = async (projectId, payload) => {
  const response = await apiClient().put(`/projects/${projectId}`, payload);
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

export const createDataset = async (projectId, formData, endDate) => {
  // New architecture: create dataset independently, then attach to project.
  const created = await apiClient().post("/datasets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  const dataset = created.data?.data || created.data;
  if (dataset?.id) {
    await apiClient().post(
      `/datasets/${dataset.id}/attach-to-project/${projectId}`,
      null,
      {
        params: { endDate: resolveEndDateParam(endDate) },
      },
    );
  }
  return dataset;
};

export const fetchAllDatasets = async () => {
  const response = await apiClient().get("/datasets");
  return response.data?.data || response.data;
};

export const fetchIndependentDatasets = async () => {
  const response = await apiClient().get("/datasets/independent");
  return response.data?.data || response.data;
};

export const createIndependentDataset = async (formData) => {
  const response = await apiClient().post("/datasets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data?.data || response.data;
};

export const updateIndependentDataset = async (datasetId, payload) => {
  const response = await apiClient().put(`/datasets/${datasetId}`, payload);
  return response.data?.data || response.data;
};

export const deleteIndependentDataset = async (datasetId) => {
  const response = await apiClient().delete(`/datasets/${datasetId}`);
  return response.data?.data || response.data;
};

export const fetchDatasetFiles = async (datasetId) => {
  const response = await apiClient().get(`/datasets/${datasetId}/files`);
  return response.data?.data || response.data;
};

export const deleteDatasetDataItems = async (datasetId, payload) => {
  const response = await apiClient().delete(`/datasets/${datasetId}/items`, {
    data: payload,
  });
  return response.data?.data || response.data;
};

export const uploadFilesToIndependentDataset = async (datasetId, formData) => {
  const response = await apiClient().post(
    `/datasets/${datasetId}/upload-files`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data?.data || response.data;
};

export const replaceIndependentDatasetFiles = async (datasetId, formData) => {
  const response = await apiClient().put(
    `/datasets/${datasetId}/replace-files`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data?.data || response.data;
};

export const attachDatasetToProject = async (datasetId, projectId, endDate) => {
  const response = await apiClient().post(
    `/datasets/${datasetId}/attach-to-project/${projectId}`,
    null,
    {
      params: { endDate: resolveEndDateParam(endDate) },
    },
  );
  return response.data?.data || response.data;
};

export const detachDatasetFromProject = async (datasetId, projectId) => {
  const response = await apiClient().delete(
    `/datasets/${datasetId}/detach-from-project/${projectId}`,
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
  const response = await apiClient().get(`/datasets/${datasetId}/items`);
  return response.data?.data || response.data;
};

export const fetchProjectDatasetFiles = async (projectId, datasetId) => {
  const response = await apiClient().get(`/datasets/${datasetId}/files`);
  return response.data?.data || response.data;
};

export const uploadFilesToProjectDataset = async (
  projectId,
  datasetId,
  formData,
) => {
  // Project dataset write flow is deprecated in favor of independent dataset flow.
  const response = await apiClient().post(
    `/datasets/${datasetId}/upload-files`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data?.data || response.data;
};

export const replaceProjectDatasetFiles = async (
  projectId,
  datasetId,
  formData,
) => {
  // Project dataset write flow is deprecated in favor of independent dataset flow.
  const response = await apiClient().put(
    `/datasets/${datasetId}/replace-files`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data?.data || response.data;
};

export const deleteProjectDataset = async (projectId, datasetId) => {
  // Project dataset write flow is deprecated in favor of independent dataset flow.
  const response = await apiClient().delete(`/datasets/${datasetId}`);
  return response.data?.data || response.data;
};

export const fetchProjectFinalizationOverview = async (projectId) => {
  const response = await apiClient().get(
    `/projects/${projectId}/finalization/overview`,
  );
  return response.data?.data || response.data;
};

export const submitProjectFinalization = async (projectId, payload) => {
  const response = await apiClient().post(
    `/projects/${projectId}/finalization/submit`,
    payload,
  );
  return response.data?.data || response.data;
};

export const fetchConsensusByAcceptance = async (
  isAccepted,
  page = 0,
  size = 200,
  sortBy = "decidedAt",
  sortDirection = "DESC",
) => {
  const response = await apiClient().get(`/consensus/acceptance/${isAccepted}`, {
    params: { page, size, sortBy, sortDirection },
  });
  return response.data?.data || response.data;
};

export const fetchApprovedAnnotationsByProject = async (
  projectId,
  page = 0,
  size = 20,
  sortBy = "createdAt",
  sortDir = "DESC",
) => {
  const response = await apiClient().get(
    `/annotations/projects/${projectId}/approved`,
    {
      params: { page, size, sortBy, sortDir },
    },
  );
  return response.data?.data || response.data;
};
