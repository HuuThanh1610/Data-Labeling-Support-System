import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  dataItems: [],
  currentItem: null,
  currentItemIndex: 0,
  labelSchema: [],
  selectedLabels: [],
  annotations: [],
  annotationType: "", // '' | 'classification' | 'bounding_box'
  tasks: [],
  tasksLoading: false,
  tasksError: null,
  myAnnotations: [],
  myAnnotationsLoading: false,
  myAnnotationsError: null,
};

const annotatorSlice = createSlice({
  name: "annotator",
  initialState,
  reducers: {
    // Data items
    setDataItems: (state, action) => {
      state.dataItems = action.payload;
    },
    setCurrentItem: (state, action) => {
      state.currentItem = action.payload;
    },
    setCurrentItemIndex: (state, action) => {
      state.currentItemIndex = action.payload;
    },

    // Navigation
    nextItem: (state) => {
      if (state.currentItemIndex < state.dataItems.length - 1) {
        state.currentItemIndex += 1;
        state.currentItem = state.dataItems[state.currentItemIndex];
      }
    },
    previousItem: (state) => {
      if (state.currentItemIndex > 0) {
        state.currentItemIndex -= 1;
        state.currentItem = state.dataItems[state.currentItemIndex];
      }
    },

    // Label management
    setLabelSchema: (state, action) => {
      state.labelSchema = action.payload;
    },
    addSelectedLabel: (state, action) => {
      const { schemaId, labelId } = action.payload;
      state.selectedLabels.push({ schemaId, labelId });
    },
    removeSelectedLabel: (state, action) => {
      const labelId = action.payload;
      state.selectedLabels = state.selectedLabels.filter(
        (item) => item.labelId !== labelId,
      );
    },
    clearSelectedLabels: (state) => {
      state.selectedLabels = [];
    },

    // Annotations
    setAnnotations: (state, action) => {
      state.annotations = action.payload;
    },
    addAnnotation: (state, action) => {
      state.annotations.push(action.payload);
    },

    // Annotation type
    setAnnotationType: (state, action) => {
      state.annotationType = action.payload;
    },

    // Reset toàn bộ khi rời trang annotation
    resetAnnotator: (state) => {
      state.dataItems = [];
      state.currentItem = null;
      state.currentItemIndex = 0;
      state.labelSchema = [];
      state.selectedLabels = [];
      state.annotations = [];
      state.annotationType = "";
    },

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
  setDataItems,
  setCurrentItem,
  setCurrentItemIndex,
  nextItem,
  previousItem,
  setLabelSchema,
  addSelectedLabel,
  removeSelectedLabel,
  clearSelectedLabels,
  setAnnotations,
  addAnnotation,
  setAnnotationType,
  resetAnnotator,
  fetchTasksRequest,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchMyAnnotationsRequest,
  fetchMyAnnotationsSuccess,
  fetchMyAnnotationsFailure,
  clearMyAnnotations,
} = annotatorSlice.actions;

export default annotatorSlice.reducer;
