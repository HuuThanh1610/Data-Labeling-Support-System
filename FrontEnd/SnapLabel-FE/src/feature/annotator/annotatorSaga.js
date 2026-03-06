import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchTasksRequest,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
} from "./annotatorSlice";
import {
  fetchTasksByAnnotatorId,
  fetchMyAnnotationsByProject,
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
    const data = yield call(
      fetchMyAnnotationsByProject,
      action.payload.projectId,
    );
    yield put(fetchMyAnnotationsSuccess(data));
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

export function* watchAnnotator() {
  yield takeLatest(fetchTasksRequest.type, fetchTasksSaga);
  yield takeLatest(fetchMyAnnotationsRequest.type, fetchMyAnnotationsSaga);
}
