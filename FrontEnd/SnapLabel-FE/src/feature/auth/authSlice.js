import { createSlice } from "@reduxjs/toolkit";
const initialState = {
  user: null,
  token: null,
  role: null,
  isRestoring: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginRequest(state, action) {
      state.loading = true;
      state.error = null;
    },
    loginSuccess(state, action) {
      state.loading = false;
      state.token = action.payload.token;
      state.role = action.payload.role ?? null;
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
      state.role = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  loginRequest,
  loginSuccess,
  loginFailure,
  logoutRequest,
  logoutSuccess,
} = authSlice.actions;
export default authSlice.reducer;
