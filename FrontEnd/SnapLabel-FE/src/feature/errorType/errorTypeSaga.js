import { call, put, takeLatest } from "redux-saga/effects";
import { toast } from "react-toastify";
import {
  createErrorType,
  deleteErrorType,
  fetchAllErrorTypes,
  updateErrorType,
} from "./errorTypeAPI";
import {
  createErrorTypeFailure,
  createErrorTypeRequest,
  createErrorTypeSuccess,
  deleteErrorTypeFailure,
  deleteErrorTypeRequest,
  deleteErrorTypeSuccess,
  fetchErrorTypesFailure,
  fetchErrorTypesRequest,
  fetchErrorTypesSuccess,
  updateErrorTypeFailure,
  updateErrorTypeRequest,
  updateErrorTypeSuccess,
} from "./errorTypeSlice";

const toErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function* fetchErrorTypesSaga() {
  try {
    const data = yield call(fetchAllErrorTypes);
    yield put(fetchErrorTypesSuccess(data || []));
  } catch (error) {
    const message = toErrorMessage(error, "Failed to load error types");
    yield put(fetchErrorTypesFailure(message));
    toast.error(message);
  }
}

function* createErrorTypeSaga(action) {
  const { payload, onSuccess, onFailure } = action.payload || {};

  try {
    yield call(createErrorType, payload);
    yield put(createErrorTypeSuccess());
    yield put(fetchErrorTypesRequest());
    toast.success("Error type created successfully.");
    if (typeof onSuccess === "function") {
      yield call(onSuccess);
    }
  } catch (error) {
    const message = toErrorMessage(error, "Failed to create error type");
    yield put(createErrorTypeFailure(message));
    toast.error(message);
    if (typeof onFailure === "function") {
      yield call(onFailure, message);
    }
  }
}

function* updateErrorTypeSaga(action) {
  const { id, payload, onSuccess, onFailure } = action.payload || {};

  try {
    yield call(updateErrorType, id, payload);
    yield put(updateErrorTypeSuccess());
    yield put(fetchErrorTypesRequest());
    toast.success("Error type updated successfully.");
    if (typeof onSuccess === "function") {
      yield call(onSuccess);
    }
  } catch (error) {
    const message = toErrorMessage(error, "Failed to update error type");
    yield put(updateErrorTypeFailure(message));
    toast.error(message);
    if (typeof onFailure === "function") {
      yield call(onFailure, message);
    }
  }
}

function* deleteErrorTypeSaga(action) {
  const { id, onSuccess, onFailure } = action.payload || {};

  try {
    yield call(deleteErrorType, id);
    yield put(deleteErrorTypeSuccess());
    yield put(fetchErrorTypesRequest());
    toast.success("Error type deleted successfully.");
    if (typeof onSuccess === "function") {
      yield call(onSuccess);
    }
  } catch (error) {
    const message = toErrorMessage(error, "Failed to delete error type");
    yield put(deleteErrorTypeFailure(message));
    toast.error(message);
    if (typeof onFailure === "function") {
      yield call(onFailure, message);
    }
  }
}

export function* watchErrorType() {
  yield takeLatest(fetchErrorTypesRequest.type, fetchErrorTypesSaga);
  yield takeLatest(createErrorTypeRequest.type, createErrorTypeSaga);
  yield takeLatest(updateErrorTypeRequest.type, updateErrorTypeSaga);
  yield takeLatest(deleteErrorTypeRequest.type, deleteErrorTypeSaga);
}

