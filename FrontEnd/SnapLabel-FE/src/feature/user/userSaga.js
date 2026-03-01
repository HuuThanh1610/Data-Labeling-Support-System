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

const formatImportErrorLine = (errorItem, index) => {
  const fullNameLabel =
    errorItem?.fullName ||
    errorItem?.fullname ||
    errorItem?.username ||
    `User ${index + 1}`;
  const reasonLabel = errorItem?.error || "Khong ro loi";

  return `${fullNameLabel}: ${reasonLabel}`;
};

function* fetchUsersSaga(action) {
  try {
    const data = yield call(fetchUsers, action.payload);
    yield put(fetchUsersSuccess(data));
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Loi tai danh sach user";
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
      "Loi tai danh sach role";
    yield put(fetchRolesFailure(message));
    toast.error(message);
  }
}

function* createUserSaga(action) {
  try {
    const data = yield call(createUser, action.payload);
    yield put(createUserSuccess(data));
    toast.success("Tao user thanh cong!");
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Loi tao user";
    yield put(createUserFailure(message));
    toast.error(message);
  }
}

function* updateUserSaga(action) {
  try {
    const { id, payload } = action.payload;
    const data = yield call(updateUser, id, payload);
    yield put(updateUserSuccess(data));
    toast.success("Cap nhat user thanh cong!");
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Loi cap nhat user";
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
      status === "ACTIVE" ? "Kich hoat thanh cong!" : "Vo hieu hoa thanh cong!";
    toast.success(successMessage);
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Loi cap nhat trang thai";
    yield put(updateUserStatusFailure(message));
    toast.error(message);
  }
}

function* importUsersSaga(action) {
  try {
    const result = yield call(importUsers, action.payload);
    yield put(importUsersSuccess(result));

    const successCount = Number(result?.successCount || 0);
    const failureCount = Number(result?.failureCount || 0);
    const importErrors = Array.isArray(result?.errors) ? result.errors : [];

    if (successCount > 0) {
      toast.success(`Da import thanh cong ${successCount} user`);
    }

    if (failureCount > 0) {
      if (importErrors.length) {
        const maxErrorLines = 5;
        const errorLines = importErrors
          .slice(0, maxErrorLines)
          .map((item, index) => formatImportErrorLine(item, index))
          .join("\n");
        const remainingCount = importErrors.length - maxErrorLines;
        const moreErrorsSuffix =
          remainingCount > 0 ? `\n... va ${remainingCount} loi khac` : "";

        toast.error(
          `Co ${failureCount} user import that bai:\n${errorLines}${moreErrorsSuffix}`,
          {
            autoClose: 12000,
            style: { whiteSpace: "pre-line" },
          }
        );
      } else {
        toast.error(
          `Co ${failureCount} user import that bai. Vui long kiem tra file Excel.`
        );
      }
    }

    if (successCount === 0 && failureCount === 0) {
      toast.info("Khong co user nao duoc import.");
    }

    // refresh list after import
    yield put(
      fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" })
    );
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || "Loi import user";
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
