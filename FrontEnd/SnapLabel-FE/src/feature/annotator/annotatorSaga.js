import { call, put, takeEvery, takeLatest } from "redux-saga/effects";
import { toast } from "react-toastify";
import {
  fetchTasksRequest,
  fetchTasksSuccess,
  fetchTasksFailure,
  updateTaskStatusRequest,
  updateTaskStatusSuccess,
  updateTaskStatusFailure,
  fetchTaskDetailRequest,
  fetchTaskDetailSuccess,
  fetchTaskDetailFailure,
  saveAnnotationRequest,
  saveAnnotationSuccess,
  saveAnnotationFailure,
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
} from "./annotatorSlice";
import {
  fetchTasksByAnnotatorId,
  fetchTaskById,
  fetchMyAnnotationsByProject,
  updateTaskStatus as updateTaskStatusApi,
  saveAnnotationToProject as saveAnnotationToProjectApi,
} from "./annotatorAPI";

function* fetchTasksSaga(action) {
  try {
    const tasks = yield call(
      fetchTasksByAnnotatorId,
      action.payload.annotatorId,
    );
    yield put(fetchTasksSuccess(tasks));
  } catch (error) {
    yield put(
      fetchTasksFailure(
        error.response?.data?.message ||
          error.message ||
          "Failed to load tasks",
      ),
    );
  }
}

function* fetchMyAnnotationsSaga(action) {
  try {
    const {
      projectId,
      pageSize = 200,
      sortBy = "createdAt",
      sortDir = "DESC",
    } = action.payload || {};

    if (!projectId) {
      throw new Error("Missing projectId");
    }

    let currentPage = 0;
    let totalPages = 1;
    let latestPageData = null;
    const mergedContent = [];

    while (currentPage < totalPages) {
      const pageData = yield call(
        fetchMyAnnotationsByProject,
        projectId,
        currentPage,
        pageSize,
        sortBy,
        sortDir,
      );

      latestPageData = pageData || {};
      const pageContent = Array.isArray(latestPageData.content)
        ? latestPageData.content
        : [];
      mergedContent.push(...pageContent);

      const parsedTotalPages = Number(latestPageData.totalPages);
      totalPages =
        Number.isFinite(parsedTotalPages) && parsedTotalPages > 0
          ? parsedTotalPages
          : currentPage + 1;

      if (latestPageData.last === true || currentPage >= totalPages - 1) {
        break;
      }

      currentPage += 1;
    }

    yield put(
      fetchMyAnnotationsSuccess({
        ...(latestPageData || {}),
        content: mergedContent,
        pageNumber: 0,
        pageSize: mergedContent.length,
        totalElements: mergedContent.length,
        totalPages: 1,
        first: true,
        last: true,
        empty: mergedContent.length === 0,
      }),
    );
  } catch (error) {
    yield put(
      fetchMyAnnotationsFailure(
        error.response?.data?.message ||
          error.message ||
          "Failed to load annotations",
      ),
    );
  }
}

function* fetchTaskDetailSaga(action) {
  const { taskId } = action.payload || {};
  if (!taskId) {
    return;
  }

  try {
    const task = yield call(fetchTaskById, taskId);
    yield put(fetchTaskDetailSuccess({ taskId, task }));
  } catch (error) {
    yield put(
      fetchTaskDetailFailure({
        taskId,
        error:
          error.response?.data?.message ||
          error.message ||
          "Failed to load task detail",
      }),
    );
  }
}

function* updateTaskStatusSaga(action) {
  const {
    taskId,
    status,
    dueDate = null,
    onSuccess,
    onFailure,
  } = action.payload || {};

  if (!taskId || !status) {
    const errorMessage = "Missing taskId or status";
    yield put(
      updateTaskStatusFailure({
        taskId,
        error: errorMessage,
      }),
    );
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
    return;
  }

  try {
    const updatedTask = yield call(updateTaskStatusApi, taskId, status, dueDate);
    yield put(
      updateTaskStatusSuccess({
        taskId,
        status,
        dueDate,
        task: updatedTask,
      }),
    );
    if (String(status || "").trim().toUpperCase() === "SUBMITTED") {
      toast.success("Task submitted successfully.");
    }
    if (typeof onSuccess === "function") {
      yield call(onSuccess, updatedTask);
    }
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to update task status";
    yield put(
      updateTaskStatusFailure({
        taskId,
        error: errorMessage,
      }),
    );
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
  }
}

function* saveAnnotationSaga(action) {
  const {
    projectId,
    dataItemId,
    resultData,
    timeSpentSeconds = 0,
    onSuccess,
    onFailure,
  } = action.payload || {};

  if (!projectId || dataItemId === null || dataItemId === undefined || resultData === null || resultData === undefined) {
    const errorMessage = "Missing annotation payload";
    yield put(saveAnnotationFailure(errorMessage));
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
    return;
  }

  try {
    const savedAnnotation = yield call(
      saveAnnotationToProjectApi,
      projectId,
      dataItemId,
      resultData,
      timeSpentSeconds,
    );
    yield put(saveAnnotationSuccess(savedAnnotation));
    if (typeof onSuccess === "function") {
      yield call(onSuccess, savedAnnotation);
    }
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to save annotation";
    yield put(saveAnnotationFailure(errorMessage));
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
  }
}

export function* watchAnnotator() {
  yield takeLatest(fetchTasksRequest.type, fetchTasksSaga);
  yield takeLatest(fetchMyAnnotationsRequest.type, fetchMyAnnotationsSaga);
  yield takeLatest(fetchTaskDetailRequest.type, fetchTaskDetailSaga);
  yield takeEvery(updateTaskStatusRequest.type, updateTaskStatusSaga);
  yield takeEvery(saveAnnotationRequest.type, saveAnnotationSaga);
}
