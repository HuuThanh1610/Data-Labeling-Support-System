import { all, call, put, takeEvery, takeLatest } from "redux-saga/effects";
import { toast } from "react-toastify";
import {
  fetchTasksRequest,
  fetchTasksSuccess,
  fetchTasksFailure,
  startTaskRequest,
  startTaskSuccess,
  startTaskFailure,
  submitTaskRequest,
  submitTaskSuccess,
  submitTaskFailure,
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
  fetchMyTasks,
  fetchTaskById,
  fetchMyAnnotationsByProject,
  startAnnotatorTask as startAnnotatorTaskApi,
  saveAnnotationToProject as saveAnnotationToProjectApi,
  submitAnnotatorTask as submitAnnotatorTaskApi,
} from "./annotatorAPI";

const mergeTasksById = (...taskGroups) => {
  const taskMap = new Map();

  taskGroups.forEach((group) => {
    (group || []).forEach((task) => {
      if (!task?.id) return;
      taskMap.set(String(task.id), task);
    });
  });

  return Array.from(taskMap.values());
};

function* fetchTasksSaga(action) {
  try {
    const scope = String(action.payload?.scope || "all")
      .trim()
      .toLowerCase();

    let tasks = [];

    if (scope === "active") {
      const [todoTasks, completedTasks] = yield all([
        call(fetchMyTasks, "todo"),
        call(fetchMyTasks, "completed"),
      ]);
      tasks = mergeTasksById(todoTasks, completedTasks);
    } else if (scope === "todo") {
      tasks = yield call(fetchMyTasks, "todo");
    } else if (scope === "history") {
      tasks = yield call(fetchMyTasks, "overdue");
    } else if (scope === "completed" || scope === "overdue") {
      tasks = yield call(fetchMyTasks, scope);
    } else {
      // Supplemental endpoint for full list.
      tasks = yield call(fetchMyTasks, "all");
    }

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

function* startTaskSaga(action) {
  const {
    taskId,
    onSuccess,
    onFailure,
  } = action.payload || {};

  if (!taskId) {
    const errorMessage = "Missing taskId";
    yield put(
      startTaskFailure({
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
    const updatedTask = yield call(startAnnotatorTaskApi, taskId);
    yield put(
      startTaskSuccess({
        taskId,
        task: updatedTask,
      }),
    );
    if (typeof onSuccess === "function") {
      yield call(onSuccess, updatedTask);
    }
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to start task";
    yield put(
      startTaskFailure({
        taskId,
        error: errorMessage,
      }),
    );
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
  }
}

function* submitTaskSaga(action) {
  const {
    taskId,
    onSuccess,
    onFailure,
  } = action.payload || {};

  if (!taskId) {
    const errorMessage = "Missing taskId";
    yield put(
      submitTaskFailure({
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
    const updatedTask = yield call(submitAnnotatorTaskApi, taskId);
    yield put(
      submitTaskSuccess({
        taskId,
        task: updatedTask,
      }),
    );
    toast.success("Task submitted successfully.");
    if (typeof onSuccess === "function") {
      yield call(onSuccess, updatedTask);
    }
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to submit task";
    yield put(
      submitTaskFailure({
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
    annotatorTaskId,
    onSuccess,
    onFailure,
  } = action.payload || {};

  if (
    !projectId ||
    dataItemId === null ||
    dataItemId === undefined ||
    resultData === null ||
    resultData === undefined ||
    annotatorTaskId === null ||
    annotatorTaskId === undefined
  ) {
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
      annotatorTaskId,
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
  yield takeEvery(startTaskRequest.type, startTaskSaga);
  yield takeEvery(submitTaskRequest.type, submitTaskSaga);
  yield takeEvery(saveAnnotationRequest.type, saveAnnotationSaga);
}
