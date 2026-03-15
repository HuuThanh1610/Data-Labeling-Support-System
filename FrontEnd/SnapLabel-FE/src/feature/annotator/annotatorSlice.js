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
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
  clearMyAnnotations,
} = annotatorSlice.actions;

export default annotatorSlice.reducer;
