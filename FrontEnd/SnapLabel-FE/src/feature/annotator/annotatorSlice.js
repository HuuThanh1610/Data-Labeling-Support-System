import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  tasks: [],
  tasksLoading: false,
  tasksError: null,
  taskStatusUpdatingById: {},
  taskStatusErrorById: {},
  taskDetailById: {},
  taskDetailLoadingById: {},
  taskDetailErrorById: {},
  saveAnnotationLoading: false,
  saveAnnotationError: null,
  myAnnotations: [],
  myAnnotationsLoading: false,
  myAnnotationsError: null,
  rejectedAnnotationsByTaskId: {},
  rejectedAnnotationsLoadingByTaskId: {},
  rejectedAnnotationsErrorByTaskId: {},
  notifications: [],
};

const annotatorSlice = createSlice({
  name: "annotator",
  initialState,
  reducers: {
    // Tasks
    fetchTasksRequest: (state) => {
      state.tasksLoading = true;
      state.tasksError = null;
    },
    fetchTasksSuccess: (state, action) => {
      state.tasksLoading = false;
      state.tasks = action.payload;
    },
    fetchTasksFailure: (state, action) => {
      state.tasksLoading = false;
      state.tasksError = action.payload;
    },
    startTaskRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = true;
      state.taskStatusErrorById[taskId] = null;
    },
    startTaskSuccess: (state, action) => {
      const { taskId, task } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = null;

      state.tasks = (state.tasks || []).map((item) => {
        if (String(item.id) !== String(taskId)) return item;
        if (task) return { ...item, ...task };
        return { ...item, status: "IN_PROGRESS" };
      });
    },
    startTaskFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = error || "Failed to start task";
    },
    submitTaskRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = true;
      state.taskStatusErrorById[taskId] = null;
    },
    submitTaskSuccess: (state, action) => {
      const { taskId, task } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = null;

      state.tasks = (state.tasks || []).map((item) => {
        if (String(item.id) !== String(taskId)) return item;
        if (task) return { ...item, ...task };
        return { ...item, status: "SUBMITTED" };
      });
    },
    submitTaskFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = error || "Failed to submit task";
    },
    fetchTaskDetailRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = true;
      state.taskDetailErrorById[taskId] = null;
    },
    fetchTaskDetailSuccess: (state, action) => {
      const { taskId, task } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = false;
      state.taskDetailErrorById[taskId] = null;
      state.taskDetailById[taskId] = task || null;
    },
    fetchTaskDetailFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = false;
      state.taskDetailErrorById[taskId] = error || "Failed to load task detail";
    },
    saveAnnotationRequest: (state) => {
      state.saveAnnotationLoading = true;
      state.saveAnnotationError = null;
    },
    saveAnnotationSuccess: (state) => {
      state.saveAnnotationLoading = false;
      state.saveAnnotationError = null;
    },
    saveAnnotationFailure: (state, action) => {
      state.saveAnnotationLoading = false;
      state.saveAnnotationError =
        action.payload || "Failed to save annotation";
    },

    fetchRejectedAnnotationsRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = true;
      state.rejectedAnnotationsErrorByTaskId[taskId] = null;
    },
    fetchRejectedAnnotationsSuccess: (state, action) => {
      const { taskId, annotations } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = false;
      state.rejectedAnnotationsErrorByTaskId[taskId] = null;
      state.rejectedAnnotationsByTaskId[taskId] = annotations || [];
    },
    fetchRejectedAnnotationsFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = false;
      state.rejectedAnnotationsErrorByTaskId[taskId] =
        error || "Failed to load rejected annotations";
      state.rejectedAnnotationsByTaskId[taskId] = [];
    },

    // My annotations (read-only view)
    fetchMyAnnotationsRequest: (state) => {
      state.myAnnotationsLoading = true;
      state.myAnnotationsError = null;
    },
    fetchMyAnnotationsSuccess: (state, action) => {
      state.myAnnotationsLoading = false;
      const data = action.payload || {};
      state.myAnnotations = data.content || [];
      state.myAnnotationsPage = {
        pageNumber: data.pageNumber,
        pageSize: data.pageSize,
        totalElements: data.totalElements,
        totalPages: data.totalPages,
        first: data.first,
        last: data.last,
        empty: data.empty,
      };
    },
    fetchMyAnnotationsFailure: (state, action) => {
      state.myAnnotationsLoading = false;
      state.myAnnotationsError = action.payload;
    },
    clearMyAnnotations: (state) => {
      state.myAnnotations = [];
      state.myAnnotationsLoading = false;
      state.myAnnotationsError = null;
    },
    addAnnotatorNotification: (state, action) => {
      const payload = action.payload || {};
      const notification = {
        id:
          payload.id ||
          `annotator-noti-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: payload.title || "New notification",
        detail: payload.detail || "",
        createdAt: payload.createdAt || new Date().toISOString(),
        route: payload.route || "/annotator/tasks",
        focusAnnotatorTaskId:
          payload.focusAnnotatorTaskId !== undefined &&
          payload.focusAnnotatorTaskId !== null
            ? String(payload.focusAnnotatorTaskId)
            : null,
        unread: true,
      };

      state.notifications = [notification, ...(state.notifications || [])].slice(0, 30);
    },
    markAllAnnotatorNotificationsAsRead: (state) => {
      state.notifications = (state.notifications || []).map((item) => ({
        ...item,
        unread: false,
      }));
    },
  },
});

export const {
  fetchTasksRequest,
  fetchTasksSuccess,
  fetchTasksFailure,
  startTaskRequest,
  startTaskSuccess,
  startTaskFailure,
  submitTaskRequest,
  submitTaskSuccess,
  submitTaskFailure,
  fetchTaskDetailRequest,
  fetchTaskDetailSuccess,
  fetchTaskDetailFailure,
  saveAnnotationRequest,
  saveAnnotationSuccess,
  saveAnnotationFailure,
  fetchRejectedAnnotationsRequest,
  fetchRejectedAnnotationsSuccess,
  fetchRejectedAnnotationsFailure,
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
  clearMyAnnotations,
  addAnnotatorNotification,
  markAllAnnotatorNotificationsAsRead,
} = annotatorSlice.actions;

export const selectAnnotatorNotifications = (state) =>
  state.annotator.notifications || [];

export default annotatorSlice.reducer;
