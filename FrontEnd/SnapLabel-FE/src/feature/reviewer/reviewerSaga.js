import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchReviewerTasksRequest,
  fetchReviewerTasksSuccess,
  fetchReviewerTasksFailure,
} from "./reviewerSlice";
import { fetchSubmittedAnnotations } from "./reviewerAPI";

function* fetchReviewerTasksSaga() {
  try {
    const annotations = yield call(fetchSubmittedAnnotations);
    yield put(fetchReviewerTasksSuccess(annotations));
  } catch (error) {
    yield put(
      fetchReviewerTasksFailure(
        error.response?.data?.message ||
          error.message ||
          "Failed to load submitted annotations",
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
