import { call, put, takeEvery, takeLatest } from "redux-saga/effects";
import {
  fetchReviewerTasksRequest,
  fetchReviewerTasksSuccess,
  fetchReviewerTasksFailure,
  fetchReviewTaskAnnotationsRequest,
  fetchReviewTaskAnnotationsSuccess,
  fetchReviewTaskAnnotationsFailure,
  fetchReviewDetailErrorTypesRequest,
  fetchReviewDetailErrorTypesSuccess,
  fetchReviewDetailErrorTypesFailure,
  syncReviewTaskStartRequest,
  syncReviewTaskStartSuccess,
  syncReviewTaskStartFailure,
  submitReviewDetailRequest,
  submitReviewDetailSuccess,
  submitReviewDetailFailure,
  completeReviewDetailTaskRequest,
  completeReviewDetailTaskSuccess,
  completeReviewDetailTaskFailure,
} from "./reviewerSlice";
import {
  completeReviewTask as completeReviewTaskApi,
  fetchErrorTypes as fetchErrorTypesApi,
  fetchReviewTaskAnnotations as fetchReviewTaskAnnotationsApi,
  fetchReviewTaskById as fetchReviewTaskByIdApi,
  fetchReviewTasksByScope,
  requestReviewTaskRelabel as requestReviewTaskRelabelApi,
  startReviewTask as startReviewTaskApi,
  submitReviewDecision as submitReviewDecisionApi,
  updateReviewDecision as updateReviewDecisionApi,
} from "./reviewerAPI";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function* runCallback(callback, payload) {
  if (typeof callback === "function") {
    yield call(callback, payload);
  }
}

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

function* fetchReviewTaskAnnotationsSaga(action) {
  const reviewTaskId = Number(action.payload?.reviewTaskId);
  const onSuccess = action.payload?.onSuccess;
  const onError = action.payload?.onError;

  try {
    if (!Number.isFinite(reviewTaskId)) {
      throw new Error("Missing review task ID.");
    }
    const annotations = yield call(fetchReviewTaskAnnotationsApi, reviewTaskId);
    yield put(fetchReviewTaskAnnotationsSuccess(annotations || []));
    yield* runCallback(onSuccess, annotations || []);
  } catch (error) {
    yield put(
      fetchReviewTaskAnnotationsFailure(
        getErrorMessage(error, "Failed to load review task annotations"),
      ),
    );
    yield* runCallback(onError, error);
  }
}

function* fetchReviewDetailErrorTypesSaga(action) {
  const onSuccess = action.payload?.onSuccess;
  const onError = action.payload?.onError;

  try {
    const errorTypes = yield call(fetchErrorTypesApi);
    yield put(fetchReviewDetailErrorTypesSuccess(errorTypes || []));
    yield* runCallback(onSuccess, errorTypes || []);
  } catch (error) {
    yield put(
      fetchReviewDetailErrorTypesFailure(
        getErrorMessage(error, "Failed to load rejection reasons"),
      ),
    );
    yield* runCallback(onError, error);
  }
}

function* syncReviewTaskStartSaga(action) {
  const reviewTaskId = Number(action.payload?.reviewTaskId);
  const onSuccess = action.payload?.onSuccess;
  const onError = action.payload?.onError;

  try {
    if (!Number.isFinite(reviewTaskId)) {
      throw new Error("Missing review task ID.");
    }

    const task = yield call(fetchReviewTaskByIdApi, reviewTaskId);
    const currentStatus = String(task?.status || "").toUpperCase();
    if (currentStatus && currentStatus !== "PENDING_REVIEW") {
      const result = { skipped: true, status: currentStatus };
      yield put(syncReviewTaskStartSuccess(result));
      yield* runCallback(onSuccess, result);
      return;
    }

    yield call(startReviewTaskApi, reviewTaskId);
    const result = { skipped: false };
    yield put(syncReviewTaskStartSuccess(result));
    yield* runCallback(onSuccess, result);
  } catch (error) {
    const statusCode = error?.response?.status ?? null;
    const normalizedMessage = String(getErrorMessage(error, "")).toLowerCase();
    if (
      statusCode === 400 ||
      statusCode === 409 ||
      normalizedMessage.includes("pending_review status")
    ) {
      const result = { skipped: true, race: true };
      yield put(syncReviewTaskStartSuccess(result));
      yield* runCallback(onSuccess, result);
      return;
    }
    yield put(
      syncReviewTaskStartFailure(
        getErrorMessage(error, "Failed to start review task"),
      ),
    );
    yield* runCallback(onError, error);
  }
}

function* submitReviewDetailSaga(action) {
  const reviewTaskId = Number(action.payload?.reviewTaskId);
  const submissions = Array.isArray(action.payload?.submissions)
    ? action.payload.submissions
    : [];
  const allowRequestRelabel = action.payload?.allowRequestRelabel !== false;
  const onSuccess = action.payload?.onSuccess;
  const onError = action.payload?.onError;
  const hasRejectedSubmission = submissions.some(
    (submission) =>
      String((submission?.payload || submission)?.status || "").toUpperCase() ===
      "REJECTED",
  );
  const shouldRequestRelabel = allowRequestRelabel && hasRejectedSubmission;

  let failedIndex = -1;
  try {
    if (!Number.isFinite(reviewTaskId)) {
      throw new Error("Missing review task ID.");
    }

    for (let idx = 0; idx < submissions.length; idx += 1) {
      failedIndex = idx;
      const submission = submissions[idx] || {};
      const mode = String(submission?.mode || "create").toLowerCase();
      const payload = submission?.payload || submission;

      if (mode === "update") {
        const reviewId = Number(submission?.reviewId);
        if (!Number.isFinite(reviewId)) {
          throw new Error("Missing review ID for update.");
        }
        yield call(updateReviewDecisionApi, reviewId, payload);
      } else {
        yield call(submitReviewDecisionApi, payload);
      }
    }

    if (shouldRequestRelabel) {
      yield call(requestReviewTaskRelabelApi, reviewTaskId);
    }

    const result = {
      reviewTaskId,
      submittedCount: submissions.length,
      hasRejectedSubmission,
      allowRequestRelabel,
      requestedRelabel: shouldRequestRelabel,
    };
    yield put(submitReviewDetailSuccess(result));
    yield* runCallback(onSuccess, result);
  } catch (error) {
    const errorMessage = getErrorMessage(error, "Failed to submit review");
    yield put(submitReviewDetailFailure(errorMessage));
    yield* runCallback(onError, {
      error,
      failedIndex,
      message: errorMessage,
    });
  }
}

function* completeReviewDetailTaskSaga(action) {
  const reviewTaskId = Number(action.payload?.reviewTaskId);
  const onSuccess = action.payload?.onSuccess;
  const onError = action.payload?.onError;

  try {
    if (!Number.isFinite(reviewTaskId)) {
      throw new Error("Missing review task ID.");
    }

    yield call(completeReviewTaskApi, reviewTaskId);
    const result = { reviewTaskId };
    yield put(completeReviewDetailTaskSuccess(result));
    yield* runCallback(onSuccess, result);
  } catch (error) {
    const errorMessage = getErrorMessage(error, "Failed to complete review task");
    yield put(completeReviewDetailTaskFailure(errorMessage));
    yield* runCallback(onError, {
      error,
      message: errorMessage,
    });
  }
}

export function* watchReviewer() {
  yield takeLatest(
    fetchReviewerTasksRequest.type,
    fetchReviewerTasksSaga,
  );
  yield takeLatest(
    fetchReviewTaskAnnotationsRequest.type,
    fetchReviewTaskAnnotationsSaga,
  );
  yield takeLatest(
    fetchReviewDetailErrorTypesRequest.type,
    fetchReviewDetailErrorTypesSaga,
  );
  yield takeLatest(
    syncReviewTaskStartRequest.type,
    syncReviewTaskStartSaga,
  );
  yield takeEvery(
    submitReviewDetailRequest.type,
    submitReviewDetailSaga,
  );
  yield takeEvery(
    completeReviewDetailTaskRequest.type,
    completeReviewDetailTaskSaga,
  );
}
