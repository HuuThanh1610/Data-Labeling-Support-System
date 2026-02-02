import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchProjectsFailure,
  fetchProjectsRequest,
  fetchProjectsSuccess,
} from "./projectSlice";
import { fetchProjects } from "./projectAPI";
import { toast } from "react-toastify";

function* fetchProjectsSaga() {
  try {
    const data = yield call(fetchProjects);
    yield put(fetchProjectsSuccess(data));
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Lỗi tải danh sách dự án";
    yield put(fetchProjectsFailure(message));
    toast.error(message);
  }
}

export function* watchProject() {
  yield takeLatest(fetchProjectsRequest.type, fetchProjectsSaga);
}
