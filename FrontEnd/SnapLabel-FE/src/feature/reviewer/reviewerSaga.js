import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchReviewerTasksRequest,
  fetchReviewerTasksSuccess,
  fetchReviewerTasksFailure,
} from "./reviewerSlice";
import { fetchTasksByReviewerId } from "./reviewerAPI";

function* fetchReviewerTasksSaga(action) {
  try {
    const tasks = yield call(
      fetchTasksByReviewerId,
      action.payload.reviewerId,
    );
    yield put(fetchReviewerTasksSuccess(tasks));
  } catch (error) {
    yield put(
      fetchReviewerTasksFailure(
        error.response?.data?.message ||
          error.message ||
          "Failed to load reviewer tasks",
      ),
    );
  }
}

export function* watchReviewer() {
  yield takeLatest(
    fetchReviewerTasksRequest.type,
    fetchReviewerTasksSaga,
  );
}
