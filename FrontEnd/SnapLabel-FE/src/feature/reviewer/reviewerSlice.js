import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  reviewerTasks: [],
  reviewerTasksLoading: false,
  reviewerTasksError: null,
  reviewTaskAnnotations: [],
  reviewTaskAnnotationsLoading: false,
  reviewTaskAnnotationsError: null,
  reviewDetailErrorTypes: [],
  reviewDetailErrorTypesLoading: false,
  reviewDetailErrorTypesError: null,
  syncReviewTaskStartLoading: false,
  syncReviewTaskStartError: null,
  syncReviewTaskStartResult: null,
  submitReviewDetailLoading: false,
  submitReviewDetailError: null,
  submitReviewDetailResult: null,
  completeReviewDetailTaskLoading: false,
  completeReviewDetailTaskError: null,
  completeReviewDetailTaskResult: null,
  notifications: [],
};

const reviewerSlice = createSlice({
  name: "reviewer",
  initialState,
  reducers: {
    fetchReviewerTasksRequest(state, action) {
      const silent = Boolean(action.payload?.silent);
      if (!silent) {
        state.reviewerTasksLoading = true;
      }
      state.reviewerTasksError = null;
    },

    fetchReviewerTasksSuccess(state, action) {
      state.reviewerTasksLoading = false;
      state.reviewerTasks = action.payload || [];
    },

    fetchReviewerTasksFailure(state, action) {
      state.reviewerTasksLoading = false;
      state.reviewerTasksError = action.payload;
    },

    fetchReviewTaskAnnotationsRequest(state) {
      state.reviewTaskAnnotationsLoading = true;
      state.reviewTaskAnnotationsError = null;
    },
    fetchReviewTaskAnnotationsSuccess(state, action) {
      state.reviewTaskAnnotationsLoading = false;
      state.reviewTaskAnnotations = action.payload || [];
    },
    fetchReviewTaskAnnotationsFailure(state, action) {
      state.reviewTaskAnnotationsLoading = false;
      state.reviewTaskAnnotationsError =
        action.payload || "Failed to load review task annotations";
    },
    fetchReviewDetailErrorTypesRequest(state) {
      state.reviewDetailErrorTypesLoading = true;
      state.reviewDetailErrorTypesError = null;
    },
    fetchReviewDetailErrorTypesSuccess(state, action) {
      state.reviewDetailErrorTypesLoading = false;
      state.reviewDetailErrorTypes = action.payload || [];
    },
    fetchReviewDetailErrorTypesFailure(state, action) {
      state.reviewDetailErrorTypesLoading = false;
      state.reviewDetailErrorTypesError =
        action.payload || "Failed to load rejection reasons";
    },
    syncReviewTaskStartRequest(state) {
      state.syncReviewTaskStartLoading = true;
      state.syncReviewTaskStartError = null;
      state.syncReviewTaskStartResult = null;
    },
    syncReviewTaskStartSuccess(state, action) {
      state.syncReviewTaskStartLoading = false;
      state.syncReviewTaskStartResult = action.payload || null;
    },
    syncReviewTaskStartFailure(state, action) {
      state.syncReviewTaskStartLoading = false;
      state.syncReviewTaskStartError = action.payload || "Failed to start review task";
    },
    submitReviewDetailRequest(state) {
      state.submitReviewDetailLoading = true;
      state.submitReviewDetailError = null;
      state.submitReviewDetailResult = null;
    },
    submitReviewDetailSuccess(state, action) {
      state.submitReviewDetailLoading = false;
      state.submitReviewDetailResult = action.payload || null;
    },
    submitReviewDetailFailure(state, action) {
      state.submitReviewDetailLoading = false;
      state.submitReviewDetailError = action.payload || "Failed to submit review";
    },
    completeReviewDetailTaskRequest(state) {
      state.completeReviewDetailTaskLoading = true;
      state.completeReviewDetailTaskError = null;
      state.completeReviewDetailTaskResult = null;
    },
    completeReviewDetailTaskSuccess(state, action) {
      state.completeReviewDetailTaskLoading = false;
      state.completeReviewDetailTaskResult = action.payload || null;
    },
    completeReviewDetailTaskFailure(state, action) {
      state.completeReviewDetailTaskLoading = false;
      state.completeReviewDetailTaskError =
        action.payload || "Failed to complete review task";
    },
    addReviewerNotification(state, action) {
      const payload = action.payload || {};
      const notification = {
        id:
          payload.id ||
          `reviewer-noti-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: payload.title || "New notification",
        detail: payload.detail || "",
        createdAt: payload.createdAt || new Date().toISOString(),
        route: payload.route || "/reviewer/queue",
        focusReviewTaskId:
          payload.focusReviewTaskId !== undefined &&
          payload.focusReviewTaskId !== null
            ? String(payload.focusReviewTaskId)
            : null,
        unread: true,
      };

      state.notifications = [notification, ...(state.notifications || [])].slice(0, 30);
    },
    markAllReviewerNotificationsAsRead(state) {
      state.notifications = (state.notifications || []).map((item) => ({
        ...item,
        unread: false,
      }));
    },
  },
});

export const {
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
  addReviewerNotification,
  markAllReviewerNotificationsAsRead,
} = reviewerSlice.actions;

export const selectReviewerNotifications = (state) =>
  state.reviewer.notifications || [];

export default reviewerSlice.reducer;
