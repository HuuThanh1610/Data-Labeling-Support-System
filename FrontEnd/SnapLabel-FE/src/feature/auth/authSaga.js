import { call, put, takeLatest } from "redux-saga/effects";
import { toast } from "react-toastify";
import {
  loginFailure,
  loginRequest,
  loginSuccess,
  logoutRequest,
  logoutSuccess,
} from "./authSlice";
import { loginAPI, logoutAPI } from "./authAPI";
import { deleteCookie, getCookie, setCookie } from "../../helper/cookie";
import { getRoleFromToken } from "../../helper/jwt";

function* loginSaga(action) {
  const { username, password } = action.payload || {};
  try {
    const data = yield call(loginAPI, username, password);
    const role = getRoleFromToken(data.token) || data.user?.roleName || null;
    if (data.token) setCookie("token", data.token);
    yield put(loginSuccess({ token: data.token, role, user: data.user }));
    toast.success("Login successful!");
  } catch (error) {
    yield put(loginFailure(error.message || "Login failed"));
    toast.error(error.message || "Login failed!");
  }
}

function* logoutSaga() {
  try {
    const token = getCookie("token");
    if (token) {
      yield call(logoutAPI, token);
    }
     deleteCookie("token");
    yield put(logoutSuccess());
    toast.success("Logout successful!");
  } catch (error) {
    toast.error("Logout failed!");
  }
}
export function* watchAuth() {
  yield takeLatest(loginRequest.type, loginSaga);
  yield takeLatest(logoutRequest.type, logoutSaga);
}
