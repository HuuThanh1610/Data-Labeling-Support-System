import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  projects: [],
  loading: false,
  error: null,
  managerDatasets: {
    datasets: [],
    loading: false,
    error: null,
    fileItems: [],
    filesLoading: false,
    filesError: null,
  },
  projectDetail: {
    project: null,
    datasets: [],
    schemas: [],
    labelsMap: {},
    guidelines: [],
    loading: false,
    error: null,
    sectionErrors: {
      general: null,
      datasets: null,
      labels: null,
      guidelines: null,
    },
  },
  projectDatasetFiles: {
    items: [],
    loading: false,
    error: null,
  },
  projectGuidelines: {
    projectId: null,
    items: [],
    loading: false,
    error: null,
  },
  wizard: {
    assignableUsers: [],
    availableDatasets: [],
    loading: false,
    error: null,
  },
};

const projectSlice = createSlice({
  name: "project",
  initialState,
  reducers: {
    fetchProjectsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchProjectsSuccess: (state, action) => {
      state.loading = false;
      state.projects = action.payload || [];
    },
    fetchProjectsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearProjectError: (state) => {
      state.error = null;
    },
    deleteProjectRequest: () => {},
    updateProjectRequest: () => {},

    fetchAllDatasetsRequest: (state) => {
      state.managerDatasets.loading = true;
      state.managerDatasets.error = null;
    },
    fetchAllDatasetsSuccess: (state, action) => {
      state.managerDatasets.loading = false;
      state.managerDatasets.datasets = action.payload || [];
    },
    fetchAllDatasetsFailure: (state, action) => {
      state.managerDatasets.loading = false;
      state.managerDatasets.error = action.payload;
    },
    createIndependentDatasetRequest: () => {},
    updateIndependentDatasetRequest: () => {},
    deleteIndependentDatasetRequest: () => {},
    deleteDatasetDataItemsRequest: () => {},
    uploadFilesToIndependentDatasetRequest: () => {},
    replaceIndependentDatasetFilesRequest: () => {},

    fetchDatasetFilesRequest: (state) => {
      state.managerDatasets.filesLoading = true;
      state.managerDatasets.filesError = null;
    },
    fetchDatasetFilesSuccess: (state, action) => {
      state.managerDatasets.filesLoading = false;
      state.managerDatasets.fileItems = action.payload || [];
    },
    fetchDatasetFilesFailure: (state, action) => {
      state.managerDatasets.filesLoading = false;
      state.managerDatasets.filesError = action.payload;
      state.managerDatasets.fileItems = [];
    },
    clearDatasetFiles: (state) => {
      state.managerDatasets.fileItems = [];
      state.managerDatasets.filesLoading = false;
      state.managerDatasets.filesError = null;
    },

    fetchProjectDetailRequest: (state) => {
      state.projectDetail.loading = true;
      state.projectDetail.error = null;
      state.projectDetail.sectionErrors = {
        general: null,
        datasets: null,
        labels: null,
        guidelines: null,
      };
    },
    fetchProjectDetailSuccess: (state, action) => {
      const payload = action.payload || {};
      state.projectDetail.loading = false;
      state.projectDetail.project = payload.project || null;
      state.projectDetail.datasets = payload.datasets || [];
      state.projectDetail.schemas = payload.schemas || [];
      state.projectDetail.labelsMap = payload.labelsMap || {};
      state.projectDetail.guidelines = payload.guidelines || [];
      state.projectDetail.sectionErrors = payload.sectionErrors || {
        general: null,
        datasets: null,
        labels: null,
        guidelines: null,
      };
    },
    fetchProjectDetailFailure: (state, action) => {
      state.projectDetail.loading = false;
      state.projectDetail.error = action.payload;
    },
    clearProjectDetail: (state) => {
      state.projectDetail = initialState.projectDetail;
    },

    fetchProjectDatasetFilesRequest: (state) => {
      state.projectDatasetFiles.loading = true;
      state.projectDatasetFiles.error = null;
    },
    fetchProjectDatasetFilesSuccess: (state, action) => {
      state.projectDatasetFiles.loading = false;
      state.projectDatasetFiles.items = action.payload || [];
    },
    fetchProjectDatasetFilesFailure: (state, action) => {
      state.projectDatasetFiles.loading = false;
      state.projectDatasetFiles.error = action.payload;
      state.projectDatasetFiles.items = [];
    },
    clearProjectDatasetFiles: (state) => {
      state.projectDatasetFiles = initialState.projectDatasetFiles;
    },

    fetchProjectGuidelinesRequest: (state, action) => {
      const nextProjectId = action.payload?.projectId ?? null;
      const prevProjectId = state.projectGuidelines.projectId;
      state.projectGuidelines.loading = true;
      state.projectGuidelines.error = null;
      state.projectGuidelines.projectId = nextProjectId;
      if (String(prevProjectId) !== String(nextProjectId)) {
        state.projectGuidelines.items = [];
      }
    },
    fetchProjectGuidelinesSuccess: (state, action) => {
      const payload = action.payload || {};
      state.projectGuidelines.loading = false;
      state.projectGuidelines.error = null;
      state.projectGuidelines.projectId = payload.projectId ?? null;
      state.projectGuidelines.items = payload.guidelines || [];
    },
    fetchProjectGuidelinesFailure: (state, action) => {
      const payload = action.payload || {};
      state.projectGuidelines.loading = false;
      state.projectGuidelines.error = payload.error || "Failed to load guidelines";
      state.projectGuidelines.projectId = payload.projectId ?? null;
      state.projectGuidelines.items = [];
    },
    clearProjectGuidelines: (state) => {
      state.projectGuidelines = initialState.projectGuidelines;
    },

    fetchWizardBootstrapRequest: (state) => {
      state.wizard.loading = true;
      state.wizard.error = null;
    },
    fetchWizardBootstrapSuccess: (state, action) => {
      const payload = action.payload || {};
      state.wizard.loading = false;
      state.wizard.assignableUsers = payload.assignableUsers || [];
      state.wizard.availableDatasets = payload.availableDatasets || [];
    },
    fetchWizardBootstrapFailure: (state, action) => {
      state.wizard.loading = false;
      state.wizard.error = action.payload;
    },
    submitProjectWizardRequest: () => {},
    fetchProjectFinalizationOverviewRequest: () => {},
    submitProjectFinalizationRequest: () => {},
    fetchProjectArchivedAcceptedConsensusRequest: () => {},
  },
});

export const {
  fetchProjectsRequest,
  fetchProjectsSuccess,
  fetchProjectsFailure,
  clearProjectError,
  deleteProjectRequest,
  updateProjectRequest,
  fetchAllDatasetsRequest,
  fetchAllDatasetsSuccess,
  fetchAllDatasetsFailure,
  createIndependentDatasetRequest,
  updateIndependentDatasetRequest,
  deleteIndependentDatasetRequest,
  deleteDatasetDataItemsRequest,
  uploadFilesToIndependentDatasetRequest,
  replaceIndependentDatasetFilesRequest,
  fetchDatasetFilesRequest,
  fetchDatasetFilesSuccess,
  fetchDatasetFilesFailure,
  clearDatasetFiles,
  fetchProjectDetailRequest,
  fetchProjectDetailSuccess,
  fetchProjectDetailFailure,
  clearProjectDetail,
  fetchProjectDatasetFilesRequest,
  fetchProjectDatasetFilesSuccess,
  fetchProjectDatasetFilesFailure,
  clearProjectDatasetFiles,
  fetchProjectGuidelinesRequest,
  fetchProjectGuidelinesSuccess,
  fetchProjectGuidelinesFailure,
  clearProjectGuidelines,
  fetchWizardBootstrapRequest,
  fetchWizardBootstrapSuccess,
  fetchWizardBootstrapFailure,
  submitProjectWizardRequest,
  fetchProjectFinalizationOverviewRequest,
  submitProjectFinalizationRequest,
  fetchProjectArchivedAcceptedConsensusRequest,
} = projectSlice.actions;

export default projectSlice.reducer;
