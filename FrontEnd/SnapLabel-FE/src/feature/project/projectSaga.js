import { call, put, takeLatest } from "redux-saga/effects";
import {
  createIndependentDatasetRequest,
  deleteDatasetDataItemsRequest,
  deleteIndependentDatasetRequest,
  deleteProjectRequest,
  fetchAllDatasetsFailure,
  fetchAllDatasetsRequest,
  fetchAllDatasetsSuccess,
  fetchDatasetFilesFailure,
  fetchDatasetFilesRequest,
  fetchDatasetFilesSuccess,
  fetchProjectArchivedAcceptedConsensusRequest,
  fetchProjectFinalizationOverviewRequest,
  fetchProjectDatasetFilesFailure,
  fetchProjectDatasetFilesRequest,
  fetchProjectDatasetFilesSuccess,
  fetchProjectGuidelinesFailure,
  fetchProjectGuidelinesRequest,
  fetchProjectGuidelinesSuccess,
  fetchProjectDetailFailure,
  fetchProjectDetailRequest,
  fetchProjectDetailSuccess,
  fetchProjectsFailure,
  fetchProjectsRequest,
  fetchProjectsSuccess,
  fetchWizardBootstrapFailure,
  fetchWizardBootstrapRequest,
  fetchWizardBootstrapSuccess,
  replaceIndependentDatasetFilesRequest,
  submitProjectFinalizationRequest,
  submitProjectWizardRequest,
  updateProjectRequest,
  updateIndependentDatasetRequest,
  uploadFilesToIndependentDatasetRequest,
} from "./projectSlice";
import {
  createIndependentDataset,
  deleteDatasetDataItems,
  completeProjectSetup,
  deleteIndependentDataset,
  deleteProject,
  fetchAllDatasets,
  fetchAssignableUsers,
  fetchConsensusByAcceptance,
  fetchDatasetFiles,
  fetchDataItems,
  fetchDatasetsByProject,
  fetchGuidelinesByProject,
  fetchLabelsBySchema,
  fetchLabelSchemasByProject,
  fetchProjectFinalizationOverview,
  fetchProjectById,
  fetchProjectDatasetFiles,
  fetchProjects,
  replaceIndependentDatasetFiles,
  submitProjectFinalization,
  updateProject,
  updateIndependentDataset,
  uploadFilesToIndependentDataset,
} from "./projectAPI";
import { toast } from "react-toastify";

const FINALIZATION_CONSENSUS_PAGE_SIZE = 200;

const normalizeDatasetItemsPayload = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

function* fetchProjectsSaga() {
  try {
    const data = yield call(fetchProjects);
    yield put(fetchProjectsSuccess(data));
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load project list";
    yield put(fetchProjectsFailure(message));
    toast.error(message);
  }
}

function* deleteProjectSaga(action) {
  const { projectId, onSuccess, onError } = action.payload || {};
  try {
    yield call(deleteProject, projectId);
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Unable to delete project";
    if (onError) onError(message);
  }
}

function* updateProjectSaga(action) {
  const { projectId, payload, onSuccess, onError } = action.payload || {};
  try {
    const updatedProject = yield call(updateProject, projectId, payload);
    const latestProjects = yield call(fetchProjects);
    yield put(fetchProjectsSuccess(latestProjects));
    if (onSuccess) onSuccess(updatedProject);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Unable to update project";
    if (onError) onError(message);
  }
}

function* fetchAllDatasetsSaga(action) {
  try {
    const data = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(data));
    if (action.payload?.onSuccess) action.payload.onSuccess(data);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load dataset list";
    yield put(fetchAllDatasetsFailure(message));
    if (action.payload?.onError) action.payload.onError(message);
  }
}

function* createIndependentDatasetSaga(action) {
  const { formData, onSuccess, onError } = action.payload || {};
  try {
    yield call(createIndependentDataset, formData);
    const data = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(data));
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to create dataset";
    if (onError) onError(message);
  }
}

function* updateIndependentDatasetSaga(action) {
  const { datasetId, payload, onSuccess, onError } = action.payload || {};
  try {
    yield call(updateIndependentDataset, datasetId, payload);
    const data = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(data));
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to update dataset";
    if (onError) onError(message);
  }
}

function* deleteIndependentDatasetSaga(action) {
  const { datasetId, onSuccess, onError } = action.payload || {};
  try {
    yield call(deleteIndependentDataset, datasetId);
    const data = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(data));
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to delete dataset";
    if (onError) onError(message);
  }
}

function* deleteDatasetDataItemsSaga(action) {
  const { datasetId, dataItemIds, onSuccess, onError } = action.payload || {};
  try {
    const response = yield call(deleteDatasetDataItems, datasetId, { dataItemIds });
    const datasets = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(datasets));
    const files = yield call(fetchDatasetFiles, datasetId);
    yield put(fetchDatasetFilesSuccess(files));
    if (onSuccess) onSuccess(response);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to delete data item(s)";
    if (onError) onError(message);
  }
}

function* fetchDatasetFilesSaga(action) {
  const { datasetId, onSuccess, onError } = action.payload || {};
  try {
    const data = yield call(fetchDatasetFiles, datasetId);
    yield put(fetchDatasetFilesSuccess(data));
    if (onSuccess) onSuccess(data);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load dataset files";
    yield put(fetchDatasetFilesFailure(message));
    if (onError) onError(message);
  }
}

function* uploadFilesToIndependentDatasetSaga(action) {
  const { datasetId, formData, onSuccess, onError } = action.payload || {};
  try {
    yield call(uploadFilesToIndependentDataset, datasetId, formData);
    const datasets = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(datasets));
    const files = yield call(fetchDatasetFiles, datasetId);
    yield put(fetchDatasetFilesSuccess(files));
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to process dataset files";
    if (onError) onError(message);
  }
}

function* replaceIndependentDatasetFilesSaga(action) {
  const { datasetId, formData, onSuccess, onError } = action.payload || {};
  try {
    yield call(replaceIndependentDatasetFiles, datasetId, formData);
    const datasets = yield call(fetchAllDatasets);
    yield put(fetchAllDatasetsSuccess(datasets));
    const files = yield call(fetchDatasetFiles, datasetId);
    yield put(fetchDatasetFilesSuccess(files));
    if (onSuccess) onSuccess();
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to process dataset files";
    if (onError) onError(message);
  }
}

function* fetchProjectDetailSaga(action) {
  const { projectId, onSuccess, onError, minimal = false } =
    action.payload || {};
  try {
    if (minimal) {
      const project = yield call(fetchProjectById, projectId);
      if (!project) {
        throw new Error("Failed to load project details");
      }

      const schemas = Array.isArray(project.labelSchemas)
        ? project.labelSchemas
        : [];
      const labelsMap = {};
      schemas.forEach((schema) => {
        labelsMap[schema.id] = Array.isArray(schema.labels)
          ? schema.labels
          : [];
      });

      const detailData = {
        project,
        datasets: Array.isArray(project.datasetIds)
          ? project.datasetIds.map((datasetId) => ({ id: datasetId }))
          : [],
        schemas,
        labelsMap,
        guidelines: Array.isArray(project.guidelines)
          ? project.guidelines
          : [],
        sectionErrors: {
          general: null,
          datasets: null,
          labels: null,
          guidelines: null,
        },
      };

      yield put(fetchProjectDetailSuccess(detailData));
      if (onSuccess) onSuccess(detailData);
      return;
    }

    const toMessage = (error, fallback) =>
      error?.response?.data?.message || error?.message || fallback;
    const safeFetch = async (fetcher, fallback, fallbackMessage) => {
      try {
        const data = await fetcher();
        return { data, error: null };
      } catch (error) {
        return {
          data: fallback,
          error: toMessage(error, fallbackMessage),
        };
      }
    };

    const [projectResult, datasetsResult, schemasResult, guidelinesResult] =
      yield call(() =>
        Promise.all([
          safeFetch(
            () => fetchProjectById(projectId),
            null,
            "Failed to load project information"
          ),
          safeFetch(
            () => fetchDatasetsByProject(projectId),
            [],
            "Failed to load datasets"
          ),
          safeFetch(
            () => fetchLabelSchemasByProject(projectId),
            [],
            "Failed to load label schemas"
          ),
          safeFetch(
            () => fetchGuidelinesByProject(projectId),
            [],
            "Failed to load guidelines"
          ),
        ])
      );

    if (!projectResult.data) {
      throw new Error(projectResult.error || "Failed to load project details");
    }

    const schemas = schemasResult.data || [];
    let labelsMap = {};
    let labelsError = null;
    if (schemas.length) {
      const labelResults = yield call(() =>
        Promise.all(
          schemas.map(async (schema) => {
            try {
              const labels = await fetchLabelsBySchema(schema.id);
              return { schemaId: schema.id, labels, error: null };
            } catch (error) {
              return {
                schemaId: schema.id,
                labels: [],
                error: toMessage(error, "Failed to load labels"),
              };
            }
          })
        )
      );
      labelsMap = {};
      labelResults.forEach((item) => {
        labelsMap[item.schemaId] = item.labels || [];
      });
      if (labelResults.some((item) => item.error)) {
        labelsError =
          "Some labels could not be loaded. Please refresh or try again later.";
      }
    }

    const detailData = {
      project: projectResult.data,
      datasets: datasetsResult.data || [],
      schemas,
      labelsMap,
      guidelines: guidelinesResult.data || [],
      sectionErrors: {
        general: null,
        datasets: datasetsResult.error,
        labels: schemasResult.error || labelsError,
        guidelines: guidelinesResult.error,
      },
    };
    yield put(fetchProjectDetailSuccess(detailData));
    if (onSuccess) onSuccess(detailData);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load project details";
    yield put(fetchProjectDetailFailure(message));
    if (onError) onError(message);
  }
}

function* fetchProjectDatasetFilesSaga(action) {
  const { projectId, datasetId, onSuccess, onError } = action.payload || {};
  try {
    const data = yield call(fetchProjectDatasetFiles, projectId, datasetId);
    yield put(fetchProjectDatasetFilesSuccess(data));
    if (onSuccess) onSuccess(data);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load file list";
    yield put(fetchProjectDatasetFilesFailure(message));
    if (onError) onError(message);
  }
}

function* fetchProjectGuidelinesSaga(action) {
  const { projectId, onSuccess, onError } = action.payload || {};
  if (!projectId) {
    const message = "Missing projectId";
    yield put(
      fetchProjectGuidelinesFailure({
        projectId: null,
        error: message,
      })
    );
    if (onError) onError(message);
    return;
  }

  try {
    const guidelines = yield call(fetchGuidelinesByProject, projectId);
    const payload = {
      projectId,
      guidelines: guidelines || [],
    };
    yield put(fetchProjectGuidelinesSuccess(payload));
    if (onSuccess) onSuccess(payload.guidelines);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load guidelines";
    yield put(
      fetchProjectGuidelinesFailure({
        projectId,
        error: message,
      })
    );
    if (onError) onError(message);
  }
}

function* fetchWizardBootstrapSaga(action) {
  try {
    const [assignableUsers, availableDatasets] = yield call(() =>
      Promise.all([fetchAssignableUsers(), fetchAllDatasets()])
    );
    const payload = {
      assignableUsers: assignableUsers || [],
      availableDatasets: availableDatasets || [],
    };
    yield put(fetchWizardBootstrapSuccess(payload));
    if (action.payload?.onSuccess) action.payload.onSuccess(payload);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load wizard data";
    yield put(fetchWizardBootstrapFailure(message));
    if (action.payload?.onError) action.payload.onError(message);
  }
}

function* submitProjectWizardSaga(action) {
  const { payload, onSuccess, onError } = action.payload || {};
  try {
    const {
      projectPayload,
      selectedDatasetIds,
      labelSchema,
      labels,
      guidelines,
    } = payload;

    const setupPayload = {
      projectPayload,
      selectedDatasetIds: (selectedDatasetIds || [])
        .map((datasetId) => Number(datasetId))
        .filter((datasetId) => Number.isFinite(datasetId)),
      labelSchema: labelSchema?.schemaName ? labelSchema : null,
      labels: (labels || []).filter((label) => label?.labelName),
      guidelines: (guidelines || []).filter((guide) => guide?.title),
    };

    const setupResult = yield call(completeProjectSetup, setupPayload);
    const project = setupResult?.project || setupResult;
    const projectId = project?.id;
    if (!projectId) throw new Error("Unable to get projectId");

    const latestProjects = yield call(fetchProjects);
    yield put(fetchProjectsSuccess(latestProjects));
    if (onSuccess) onSuccess(project);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to create project";
    if (onError) onError(message);
  }
}

function* fetchProjectArchivedAcceptedConsensusSaga(action) {
  const { datasetIds, onSuccess, onError } = action.payload || {};
  try {
    const normalizedDatasetIds = (Array.isArray(datasetIds) ? datasetIds : [])
      .map((datasetId) => Number(datasetId))
      .filter((datasetId) => Number.isFinite(datasetId));

    if (!normalizedDatasetIds.length) {
      if (onSuccess) onSuccess([]);
      return;
    }

    const datasetItemsPayloadList = yield call(() =>
      Promise.all(
        normalizedDatasetIds.map((datasetId) => fetchDataItems(null, datasetId))
      )
    );

    const projectDataItemIds = new Set();
    (datasetItemsPayloadList || []).forEach((datasetItemsPayload) => {
      const dataItems = normalizeDatasetItemsPayload(datasetItemsPayload);
      dataItems.forEach((item) => {
        const dataItemId = Number(item?.id ?? item?.dataItemId);
        if (Number.isFinite(dataItemId)) {
          projectDataItemIds.add(dataItemId);
        }
      });
    });

    if (!projectDataItemIds.size) {
      if (onSuccess) onSuccess([]);
      return;
    }

    let page = 0;
    let totalPages = 1;
    const acceptedRows = [];

    while (page < totalPages) {
      const consensusPage = yield call(
        fetchConsensusByAcceptance,
        true,
        page,
        FINALIZATION_CONSENSUS_PAGE_SIZE,
        "decidedAt",
        "DESC"
      );

      const pageRows = Array.isArray(consensusPage?.content)
        ? consensusPage.content
        : [];

      pageRows.forEach((row) => {
        const dataItemId = Number(row?.dataItemId);
        if (Number.isFinite(dataItemId) && projectDataItemIds.has(dataItemId)) {
          acceptedRows.push(row);
        }
      });

      const parsedTotalPages = Number(consensusPage?.totalPages);
      totalPages =
        Number.isFinite(parsedTotalPages) && parsedTotalPages > 0
          ? parsedTotalPages
          : 1;
      page += 1;
    }

    if (onSuccess) onSuccess(acceptedRows);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load selected annotations.";
    if (onError) onError(message);
  }
}

function* fetchProjectFinalizationOverviewSaga(action) {
  const { projectId, onSuccess, onError } = action.payload || {};
  try {
    const data = yield call(fetchProjectFinalizationOverview, projectId);
    if (onSuccess) onSuccess(data);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to load project finalization overview";
    if (onError) onError(message);
  }
}

function* submitProjectFinalizationSaga(action) {
  const { projectId, payload, onSuccess, onError } = action.payload || {};
  try {
    const result = yield call(submitProjectFinalization, projectId, payload);
    if (onSuccess) onSuccess(result);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Failed to submit project finalization";
    if (onError) onError(message);
  }
}

export function* watchProject() {
  yield takeLatest(fetchProjectsRequest.type, fetchProjectsSaga);
  yield takeLatest(deleteProjectRequest.type, deleteProjectSaga);
  yield takeLatest(updateProjectRequest.type, updateProjectSaga);
  yield takeLatest(fetchAllDatasetsRequest.type, fetchAllDatasetsSaga);
  yield takeLatest(
    createIndependentDatasetRequest.type,
    createIndependentDatasetSaga
  );
  yield takeLatest(
    updateIndependentDatasetRequest.type,
    updateIndependentDatasetSaga
  );
  yield takeLatest(
    deleteIndependentDatasetRequest.type,
    deleteIndependentDatasetSaga
  );
  yield takeLatest(
    deleteDatasetDataItemsRequest.type,
    deleteDatasetDataItemsSaga
  );
  yield takeLatest(fetchDatasetFilesRequest.type, fetchDatasetFilesSaga);
  yield takeLatest(
    uploadFilesToIndependentDatasetRequest.type,
    uploadFilesToIndependentDatasetSaga
  );
  yield takeLatest(
    replaceIndependentDatasetFilesRequest.type,
    replaceIndependentDatasetFilesSaga
  );
  yield takeLatest(fetchProjectDetailRequest.type, fetchProjectDetailSaga);
  yield takeLatest(
    fetchProjectDatasetFilesRequest.type,
    fetchProjectDatasetFilesSaga
  );
  yield takeLatest(
    fetchProjectGuidelinesRequest.type,
    fetchProjectGuidelinesSaga
  );
  yield takeLatest(fetchWizardBootstrapRequest.type, fetchWizardBootstrapSaga);
  yield takeLatest(submitProjectWizardRequest.type, submitProjectWizardSaga);
  yield takeLatest(
    fetchProjectArchivedAcceptedConsensusRequest.type,
    fetchProjectArchivedAcceptedConsensusSaga,
  );
  yield takeLatest(
    fetchProjectFinalizationOverviewRequest.type,
    fetchProjectFinalizationOverviewSaga,
  );
  yield takeLatest(
    submitProjectFinalizationRequest.type,
    submitProjectFinalizationSaga,
  );
}
