import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  token: null,
  isRestoring: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginRequest(state) {
      state.loading = true;
      state.error = null;
    },
    loginSuccess(state, action) {
      state.loading = false;
      state.token = action.payload.token;
      state.user = action.payload.user ?? null;
      state.error = null;
    },
    loginFailure(state, action) {
      state.loading = false;
      state.error = action.payload ?? "Login failed";
    },
    logoutRequest(state) {
      state.loading = true;
    },
    logoutSuccess(state) {
      state.user = null;
      state.token = null;
      state.loading = false;
      state.error = null;
    },
    restoreTokenRequest(state) {
      state.isRestoring = true;
    },
    restoreTokenSuccess(state, action) {
      state.isRestoring = false;
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    restoreTokenFailure(state) {
      state.isRestoring = false;
      state.token = null;
      state.user = null;
    },
  },
});

export const {
  loginRequest,
  loginSuccess,
  loginFailure,
  logoutRequest,
  logoutSuccess,
  restoreTokenRequest,
  restoreTokenSuccess,
  restoreTokenFailure,
} = authSlice.actions;

export default authSlice.reducer;
