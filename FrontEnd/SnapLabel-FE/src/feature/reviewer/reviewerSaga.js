import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchReviewerTasksRequest,
  fetchReviewerTasksSuccess,
  fetchReviewerTasksFailure,
} from "./reviewerSlice";
import { fetchReviewTasksByScope } from "./reviewerAPI";

function* fetchReviewerTasksSaga(action) {
  const scope = String(action.payload?.scope || "todo")
    .trim()
    .toLowerCase();

  try {
    const reviewTasks = yield call(fetchReviewTasksByScope, scope);
    yield put(fetchReviewerTasksSuccess(reviewTasks));
  } catch (error) {
    yield put(
      fetchReviewerTasksFailure(
        error.response?.data?.message ||
          error.message ||
          "Failed to load review tasks",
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
