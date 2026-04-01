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
  fetchRejectedAnnotationsRequest,
  fetchRejectedAnnotationsSuccess,
  fetchRejectedAnnotationsFailure,
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
} from "./annotatorSlice";
import {
  fetchMyTasks,
  fetchMyTasksByStatus,
  fetchMyAnnotationsByTask,
  fetchTaskById,
  fetchMyAnnotationsByProject,
  fetchRejectedAnnotationsForTask,
  startAnnotatorTask as startAnnotatorTaskApi,
  saveAnnotationToProject as saveAnnotationToProjectApi,
  updateAnnotationInProject as updateAnnotationInProjectApi,
  submitAnnotatorTask as submitAnnotatorTaskApi,
} from "./annotatorAPI";

// Gộp nhiều danh sách task và loại bỏ trùng theo id.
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

// Xử lý tải danh sách task theo scope hiển thị của màn annotator.
function* fetchTasksSaga(action) {
  try {
    const scope = String(action.payload?.scope || "all")
      .trim()
      .toLowerCase();

    let tasks = [];

    if (scope === "active") {
      tasks = yield call(fetchMyTasks, "todo");
    } else if (scope === "todo") {
      tasks = yield call(fetchMyTasks, "todo");
    } else if (scope === "relabel") {
      tasks = yield call(fetchMyTasksByStatus, "REWORK_REQUIRED");
    } else if (scope === "history") {
      const [submittedTasks, overdueTasks] = yield all([
        call(fetchMyTasks, "completed"),
        call(fetchMyTasks, "overdue"),
      ]);
      tasks = mergeTasksById(submittedTasks, overdueTasks);
    } else if (scope === "completed" || scope === "overdue") {
      tasks = yield call(fetchMyTasks, scope);
    } else {
      // Endpoint bổ sung để lấy đầy đủ danh sách task.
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

// Tải danh sách annotation bị reject của một task để hiển thị chế độ relabel.
function* fetchRejectedAnnotationsSaga(action) {
  const { taskId, onSuccess, onFailure } = action.payload || {};

  if (!taskId) {
    return;
  }

  try {
    const annotations = yield call(fetchRejectedAnnotationsForTask, taskId);
    yield put(
      fetchRejectedAnnotationsSuccess({
        taskId,
        annotations: annotations || [],
      }),
    );
    if (typeof onSuccess === "function") {
      yield call(onSuccess, annotations || []);
    }
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to load rejected annotations";
    yield put(
      fetchRejectedAnnotationsFailure({
        taskId,
        error: errorMessage,
      }),
    );
    if (typeof onFailure === "function") {
      yield call(onFailure, errorMessage);
    }
  }
}

// Tải toàn bộ annotation của tôi theo task/project bằng cách gom dữ liệu qua nhiều trang.
function* fetchMyAnnotationsSaga(action) {
  try {
    const {
      taskId,
      projectId,
      pageSize = 200,
      sortBy = "createdAt",
      sortDir = "DESC",
    } = action.payload || {};

    const hasTaskId = Boolean(taskId);
    const hasProjectId = Boolean(projectId);
    if (!hasTaskId && !hasProjectId) {
      throw new Error("Missing taskId or projectId");
    }

    let currentPage = 0;
    let totalPages = 1;
    let latestPageData = null;
    const mergedContent = [];

    while (currentPage < totalPages) {
      const pageData = yield call(
        hasTaskId ? fetchMyAnnotationsByTask : fetchMyAnnotationsByProject,
        hasTaskId ? taskId : projectId,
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

// Lấy chi tiết task theo taskId để bổ sung context cho trang annotate.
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

// Gọi API bắt đầu task và cập nhật state + callback kết quả.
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

// Gọi API submit task và cập nhật state sau khi nộp.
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

// Lưu annotation: nếu đã có annotationId thì update, chưa có thì tạo mới.
function* saveAnnotationSaga(action) {
  const {
    projectId,
    annotationId,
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
    const normalizedAnnotationId = Number(annotationId);
    const hasExistingAnnotation =
      Number.isFinite(normalizedAnnotationId) && normalizedAnnotationId > 0;
    let savedAnnotation = null;

    if (hasExistingAnnotation) {
      savedAnnotation = yield call(
        updateAnnotationInProjectApi,
        projectId,
        normalizedAnnotationId,
        dataItemId,
        resultData,
        timeSpentSeconds,
        annotatorTaskId,
      );
    } else {
      savedAnnotation = yield call(
        saveAnnotationToProjectApi,
        projectId,
        dataItemId,
        resultData,
        timeSpentSeconds,
        annotatorTaskId,
      );
    }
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

// Đăng ký watcher để ánh xạ action Redux sang saga xử lý tương ứng.
export function* watchAnnotator() {
  yield takeLatest(fetchTasksRequest.type, fetchTasksSaga);
  yield takeLatest(
    fetchRejectedAnnotationsRequest.type,
    fetchRejectedAnnotationsSaga,
  );
  yield takeLatest(fetchMyAnnotationsRequest.type, fetchMyAnnotationsSaga);
  yield takeLatest(fetchTaskDetailRequest.type, fetchTaskDetailSaga);
  yield takeEvery(startTaskRequest.type, startTaskSaga);
  yield takeEvery(submitTaskRequest.type, submitTaskSaga);
  yield takeEvery(saveAnnotationRequest.type, saveAnnotationSaga);
}
