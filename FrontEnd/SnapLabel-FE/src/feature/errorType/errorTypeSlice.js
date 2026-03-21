import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  loading: false,
  mutating: false,
  error: null,
};

const errorTypeSlice = createSlice({
  name: "errorType",
  initialState,
  reducers: {
    fetchErrorTypesRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchErrorTypesSuccess(state, action) {
      state.loading = false;
      state.items = action.payload || [];
    },
    fetchErrorTypesFailure(state, action) {
      state.loading = false;
      state.error = action.payload || "Failed to load error types";
    },

    createErrorTypeRequest(state) {
      state.mutating = true;
      state.error = null;
    },
    createErrorTypeSuccess(state) {
      state.mutating = false;
    },
    createErrorTypeFailure(state, action) {
      state.mutating = false;
      state.error = action.payload || "Failed to create error type";
    },

    updateErrorTypeRequest(state) {
      state.mutating = true;
      state.error = null;
    },
    updateErrorTypeSuccess(state) {
      state.mutating = false;
    },
    updateErrorTypeFailure(state, action) {
      state.mutating = false;
      state.error = action.payload || "Failed to update error type";
    },

    deleteErrorTypeRequest(state) {
      state.mutating = true;
      state.error = null;
    },
    deleteErrorTypeSuccess(state) {
      state.mutating = false;
    },
    deleteErrorTypeFailure(state, action) {
      state.mutating = false;
      state.error = action.payload || "Failed to delete error type";
    },

    clearErrorTypeError(state) {
      state.error = null;
    },
  },
});

export const {
  fetchErrorTypesRequest,
  fetchErrorTypesSuccess,
  fetchErrorTypesFailure,
  createErrorTypeRequest,
  createErrorTypeSuccess,
  createErrorTypeFailure,
  updateErrorTypeRequest,
  updateErrorTypeSuccess,
  updateErrorTypeFailure,
  deleteErrorTypeRequest,
  deleteErrorTypeSuccess,
  deleteErrorTypeFailure,
  clearErrorTypeError,
} = errorTypeSlice.actions;

export default errorTypeSlice.reducer;

