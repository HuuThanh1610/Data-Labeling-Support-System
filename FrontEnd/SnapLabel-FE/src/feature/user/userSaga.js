import { call, put, takeLatest } from "redux-saga/effects";
import {
  fetchUsersRequest,
  fetchUsersSuccess,
  fetchUsersFailure,
  fetchRolesRequest,
  fetchRolesSuccess,
  fetchRolesFailure,
  createUserRequest,
  createUserSuccess,
  createUserFailure,
  updateUserRequest,
  updateUserSuccess,
  updateUserFailure,
  updateUserStatusRequest,
  updateUserStatusSuccess,
  updateUserStatusFailure,
  importUsersRequest,
  importUsersSuccess,
  importUsersFailure,
} from "./userSlice";

import { toast } from "react-toastify";
import {
  fetchUsers,
  fetchRoles,
  createUser,
  updateUser,
  updateUserStatus,
  importUsers,
} from "./userAPI";

function* fetchUsersSaga(action) {
  try {
    const data = yield call(fetchUsers, action.payload);
    yield put(fetchUsersSuccess(data));
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Lỗi tải danh sách user";
    yield put(fetchUsersFailure(message));
    toast.error(message);
  }
}

function* fetchRolesSaga() {
  try {
    const data = yield call(fetchRoles);
    yield put(fetchRolesSuccess(data));
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Lỗi tải danh sách role";
    yield put(fetchRolesFailure(message));
    toast.error(message);
  }
}

function* createUserSaga(action) {
  try {
    const data = yield call(createUser, action.payload);
    yield put(createUserSuccess(data));
    toast.success("Tạo user thành công!");
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Lỗi tạo user";
    yield put(createUserFailure(message));
    toast.error(message);
  }
}

function* updateUserSaga(action) {
  try {
    const { id, payload } = action.payload;
    const data = yield call(updateUser, id, payload);
    yield put(updateUserSuccess(data));
    toast.success("Cập nhật user thành công!");
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Lỗi cập nhật user";
    yield put(updateUserFailure(message));
    toast.error(message);
  }
}

function* updateUserStatusSaga(action) {
  try {
    const { id, status } = action.payload;
    const data = yield call(updateUserStatus, id, status);
    yield put(updateUserStatusSuccess({ id, status: data?.status || status }));
    const successMessage =
      status === "ACTIVE"
        ? "Kích hoạt thành công!"
        : "Vô hiệu hóa thành công!";
    toast.success(successMessage);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Lỗi cập nhật trạng thái";
    yield put(updateUserStatusFailure(message));
    toast.error(message);
  }
}

function* importUsersSaga(action) {
  try {
    const result = yield call(importUsers, action.payload);
    yield put(importUsersSuccess(result));
    toast.success(
      `Import thành công ${result.successCount}/${result.totalRows}. Lỗi: ${result.failureCount}`,
    );
    // refresh list after import
    yield put(
      fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" }),
    );
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Lỗi import user";
    yield put(importUsersFailure(message));
    toast.error(message);
  }
}

export function* watchUser() {
  yield takeLatest(fetchUsersRequest.type, fetchUsersSaga);
  yield takeLatest(fetchRolesRequest.type, fetchRolesSaga);
  yield takeLatest(createUserRequest.type, createUserSaga);
  yield takeLatest(updateUserRequest.type, updateUserSaga);
  yield takeLatest(updateUserStatusRequest.type, updateUserStatusSaga);
  yield takeLatest(importUsersRequest.type, importUsersSaga);
}
