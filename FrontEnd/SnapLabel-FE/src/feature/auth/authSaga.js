import { call, put, takeLatest } from "redux-saga/effects";
import { toast } from "react-toastify";
import { jwtDecode } from "jwt-decode";
import {
  loginFailure,
  loginRequest,
  loginSuccess,
  logoutRequest,
  logoutSuccess,
  restoreTokenRequest,
  restoreTokenSuccess,
  restoreTokenFailure,
} from "./authSlice";
import { loginAPI } from "./authAPI";
import { deleteCookie, getCookie, setCookie } from "../../helper/cookie";

function* loginSaga(action) {
  const { username, password, navigate } = action.payload || {};
  try {
    const data = yield call(loginAPI, username, password);

    if (data.token) {
      setCookie("token", data.token, 1);

      const decoded = jwtDecode(data.token);
      const user = {
        id: data.user?.id ?? null,
        role: decoded.role || decoded.authorities?.[0] || null,
        username: decoded.sub || decoded.username || null,
      };

      setCookie("id", user.id, 1);

      yield put(loginSuccess({ token: data.token, user }));
      toast.success("Login successful!");

      // Chuyển trang dựa vào role
      if (navigate) {
        if (user.role === "ADMIN") {
          navigate("/admin/dashboard", { replace: true });
        } else if (user.role === "MANAGER") {
          navigate("/manager/dashboard", { replace: true });
        } else if (user.role === "REVIEWER") {
          navigate("/reviewer/dashboard", { replace: true });
        } else if (user.role === "ANNOTATOR") {
          navigate("/annotator/tasks", { replace: true });
        }
      }
    }
  } catch (error) {
    yield put(loginFailure(error.message || "Login failed"));
    toast.error(error.message || "Login failed!");
  }
}

function* restoreTokenSaga() {
  try {
    const token = getCookie("token");

    if (!token || token === "") {
      yield put(restoreTokenFailure());
      return;
    }

    const decoded = jwtDecode(token);
    const user = {
      id: getCookie("id") ? Number(getCookie("id")) : null,
      role: decoded.role || decoded.authorities?.[0] || null,
      username: decoded.sub || decoded.username || null,
    };

    yield put(restoreTokenSuccess({ token, user }));
  } catch {
    deleteCookie("token");
    deleteCookie("id");
    yield put(restoreTokenFailure());
  }
}

function* logoutSaga() {
  try {
    deleteCookie("token");
    deleteCookie("id");
    localStorage.clear();
    sessionStorage.clear();
    yield put(logoutSuccess());
    toast.success("Logout successful!");
  } catch {
    deleteCookie("token");
    deleteCookie("id");
    localStorage.clear();
    sessionStorage.clear();
    yield put(logoutSuccess());
    toast.error("Logout failed!");
  }
}

export function* watchAuth() {
  yield takeLatest(loginRequest.type, loginSaga);
  yield takeLatest(logoutRequest.type, logoutSaga);
  yield takeLatest(restoreTokenRequest.type, restoreTokenSaga);
}


