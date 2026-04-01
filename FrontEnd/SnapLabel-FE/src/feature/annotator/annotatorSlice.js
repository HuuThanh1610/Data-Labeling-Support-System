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
    // Nhóm task
    // Đặt trạng thái loading khi bắt đầu gọi API lấy danh sách task.
    fetchTasksRequest: (state) => {
      state.tasksLoading = true;
      state.tasksError = null;
    },
    // Lưu danh sách task đã tải thành công.
    fetchTasksSuccess: (state, action) => {
      state.tasksLoading = false;
      state.tasks = action.payload;
    },
    // Lưu lỗi khi tải danh sách task thất bại.
    fetchTasksFailure: (state, action) => {
      state.tasksLoading = false;
      state.tasksError = action.payload;
    },
    // Đánh dấu task đang được gọi API start.
    startTaskRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = true;
      state.taskStatusErrorById[taskId] = null;
    },
    // Cập nhật task sau khi start thành công.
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
    // Lưu lỗi start task theo từng taskId.
    startTaskFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = error || "Failed to start task";
    },
    // Đánh dấu task đang được gọi API submit.
    submitTaskRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = true;
      state.taskStatusErrorById[taskId] = null;
    },
    // Cập nhật task sau khi submit thành công.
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
    // Lưu lỗi submit task theo từng taskId.
    submitTaskFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskStatusUpdatingById[taskId] = false;
      state.taskStatusErrorById[taskId] = error || "Failed to submit task";
    },
    // Đánh dấu đang tải chi tiết của một task.
    fetchTaskDetailRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = true;
      state.taskDetailErrorById[taskId] = null;
    },
    // Lưu chi tiết task sau khi tải thành công.
    fetchTaskDetailSuccess: (state, action) => {
      const { taskId, task } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = false;
      state.taskDetailErrorById[taskId] = null;
      state.taskDetailById[taskId] = task || null;
    },
    // Lưu lỗi khi tải chi tiết task thất bại.
    fetchTaskDetailFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.taskDetailLoadingById[taskId] = false;
      state.taskDetailErrorById[taskId] = error || "Failed to load task detail";
    },
    // Bật trạng thái loading khi bắt đầu lưu annotation.
    saveAnnotationRequest: (state) => {
      state.saveAnnotationLoading = true;
      state.saveAnnotationError = null;
    },
    // Tắt loading khi lưu annotation thành công.
    saveAnnotationSuccess: (state) => {
      state.saveAnnotationLoading = false;
      state.saveAnnotationError = null;
    },
    // Lưu lỗi khi lưu annotation thất bại.
    saveAnnotationFailure: (state, action) => {
      state.saveAnnotationLoading = false;
      state.saveAnnotationError =
        action.payload || "Failed to save annotation";
    },

    // Đánh dấu đang tải annotation bị reject theo taskId.
    fetchRejectedAnnotationsRequest: (state, action) => {
      const { taskId } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = true;
      state.rejectedAnnotationsErrorByTaskId[taskId] = null;
    },
    // Lưu danh sách annotation bị reject khi tải thành công.
    fetchRejectedAnnotationsSuccess: (state, action) => {
      const { taskId, annotations } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = false;
      state.rejectedAnnotationsErrorByTaskId[taskId] = null;
      state.rejectedAnnotationsByTaskId[taskId] = annotations || [];
    },
    // Lưu lỗi khi tải annotation reject thất bại và reset danh sách của task đó.
    fetchRejectedAnnotationsFailure: (state, action) => {
      const { taskId, error } = action.payload || {};
      if (!taskId) return;
      state.rejectedAnnotationsLoadingByTaskId[taskId] = false;
      state.rejectedAnnotationsErrorByTaskId[taskId] =
        error || "Failed to load rejected annotations";
      state.rejectedAnnotationsByTaskId[taskId] = [];
    },

    // Annotation của tôi (màn read-only)
    // Bật loading khi bắt đầu tải danh sách annotation của tôi.
    fetchMyAnnotationsRequest: (state) => {
      state.myAnnotationsLoading = true;
      state.myAnnotationsError = null;
    },
    // Lưu danh sách + metadata phân trang annotation của tôi.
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
    // Lưu lỗi khi tải annotation của tôi thất bại.
    fetchMyAnnotationsFailure: (state, action) => {
      state.myAnnotationsLoading = false;
      state.myAnnotationsError = action.payload;
    },
    // Xóa toàn bộ dữ liệu annotation cá nhân trên store.
    clearMyAnnotations: (state) => {
      state.myAnnotations = [];
      state.myAnnotationsLoading = false;
      state.myAnnotationsError = null;
    },
    // Thêm một thông báo mới vào danh sách thông báo của annotator.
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
    // Đánh dấu tất cả thông báo của annotator là đã đọc.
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

// Lấy danh sách thông báo annotator từ Redux store.
export const selectAnnotatorNotifications = (state) =>
  state.annotator.notifications || [];

export default annotatorSlice.reducer;
