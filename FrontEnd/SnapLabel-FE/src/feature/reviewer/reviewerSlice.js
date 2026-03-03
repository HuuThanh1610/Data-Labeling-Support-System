import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  // { [taskId]: { [itemId]: { decision: 'approve'|'reject'|null, comment: '' } } }
  taskDecisions: {},
  // { [taskId]: [...items] }  — lưu items để restore khi quay lại
  taskItems: {},
  // { [taskId]: number } — index ảnh đang xem
  taskCurrentIndex: {},
};

const reviewerSlice = createSlice({
  name: "reviewer",
  initialState,
  reducers: {
    // Khởi tạo dữ liệu cho một task (chỉ khi chưa có)
    initTaskReview(state, action) {
      const { taskId, items } = action.payload;
      if (!state.taskItems[taskId]) {
        state.taskItems[taskId] = items;
      }
      if (!state.taskDecisions[taskId]) {
        const init = {};
        items.forEach((item) => {
          init[item.id] = { decision: null, comment: "" };
        });
        state.taskDecisions[taskId] = init;
      }
      if (state.taskCurrentIndex[taskId] === undefined) {
        state.taskCurrentIndex[taskId] = 0;
      }
    },

    // Cập nhật quyết định cho một item
    setItemDecision(state, action) {
      const { taskId, itemId, decision } = action.payload;
      if (state.taskDecisions[taskId]) {
        state.taskDecisions[taskId][itemId] = {
          ...state.taskDecisions[taskId][itemId],
          decision,
        };
      }
    },

    // Cập nhật nhận xét cho một item
    setItemComment(state, action) {
      const { taskId, itemId, comment } = action.payload;
      if (state.taskDecisions[taskId]) {
        state.taskDecisions[taskId][itemId] = {
          ...state.taskDecisions[taskId][itemId],
          comment,
        };
      }
    },

    // Lưu index ảnh đang xem
    setTaskCurrentIndex(state, action) {
      const { taskId, index } = action.payload;
      state.taskCurrentIndex[taskId] = index;
    },

    // Delete dữ liệu sau khi nộp
    clearTaskReview(state, action) {
      const { taskId } = action.payload;
      delete state.taskDecisions[taskId];
      delete state.taskItems[taskId];
      delete state.taskCurrentIndex[taskId];
    },
  },
});

export const {
  initTaskReview,
  setItemDecision,
  setItemComment,
  setTaskCurrentIndex,
  clearTaskReview,
} = reviewerSlice.actions;

// Selectors
export const selectTaskItems = (taskId) => (state) =>
  state.reviewer.taskItems[taskId] || [];

export const selectTaskDecisions = (taskId) => (state) =>
  state.reviewer.taskDecisions[taskId] || {};

export const selectTaskCurrentIndex = (taskId) => (state) =>
  state.reviewer.taskCurrentIndex[taskId] ?? 0;

export default reviewerSlice.reducer;
