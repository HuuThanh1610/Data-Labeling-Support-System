import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  tasks: [],
  currentTask: null,
  dataItems: [],
  currentItem: null,
  currentItemIndex: 0,
  labelSchema: [],
  selectedLabels: [],
  annotations: [],
  // Bounding box specific state
  boundingBoxes: [],
  selectedBoxId: null,
  isDrawingBox: false,
  annotationType: "", // '' | 'classification' | 'bounding_box'
  dashboardStats: null,
  guidelines: [],
  loading: false,
  error: null,
};

const annotatorSlice = createSlice({
  name: "annotator",
  initialState,
  reducers: {
    // Loading states
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },

    // Task management
    setTasks: (state, action) => {
      state.tasks = action.payload;
    },
    setCurrentTask: (state, action) => {
      state.currentTask = action.payload;
    },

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
    setSelectedLabels: (state, action) => {
      state.selectedLabels = action.payload;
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
    updateAnnotation: (state, action) => {
      const { id, ...updates } = action.payload;
      const index = state.annotations.findIndex(
        (annotation) => annotation.id === id,
      );
      if (index !== -1) {
        state.annotations[index] = { ...state.annotations[index], ...updates };
      }
    },

    // Dashboard
    setDashboardStats: (state, action) => {
      state.dashboardStats = action.payload;
    },

    // Guidelines
    setGuidelines: (state, action) => {
      state.guidelines = action.payload;
    },

    // Bounding box management
    setBoundingBoxes: (state, action) => {
      console.log("🔥 Redux setBoundingBoxes called with:", action.payload);
      console.log("🔥 Previous state:", state.boundingBoxes);
      state.boundingBoxes = action.payload;
      console.log("🔥 New state:", state.boundingBoxes);
    },
    addBoundingBox: (state, action) => {
      state.boundingBoxes.push(action.payload);
    },
    updateBoundingBox: (state, action) => {
      const { id, ...updates } = action.payload;
      const index = state.boundingBoxes.findIndex((box) => box.id === id);
      if (index !== -1) {
        state.boundingBoxes[index] = {
          ...state.boundingBoxes[index],
          ...updates,
        };
      }
    },
    removeBoundingBox: (state, action) => {
      const id = action.payload;
      state.boundingBoxes = state.boundingBoxes.filter((box) => box.id !== id);
      if (state.selectedBoxId === id) {
        state.selectedBoxId = null;
      }
    },
    setSelectedBoxId: (state, action) => {
      state.selectedBoxId = action.payload;
    },
    setIsDrawingBox: (state, action) => {
      state.isDrawingBox = action.payload;
    },
    setAnnotationType: (state, action) => {
      state.annotationType = action.payload;
    },

    // Reset functions
    resetAnnotationState: (state) => {
      state.currentTask = null;
      state.dataItems = [];
      state.currentItem = null;
      state.currentItemIndex = 0;
      state.labelSchema = [];
      state.selectedLabels = [];
      state.annotations = [];
      state.boundingBoxes = [];
      state.selectedBoxId = null;
      state.isDrawingBox = false;
    },

    resetAll: (state) => {
      return initialState;
    },
  },
});

// Action creators
export const {
  setLoading,
  setError,
  clearError,
  setTasks,
  setCurrentTask,
  setDataItems,
  setCurrentItem,
  setCurrentItemIndex,
  nextItem,
  previousItem,
  setLabelSchema,
  setSelectedLabels,
  addSelectedLabel,
  removeSelectedLabel,
  clearSelectedLabels,
  setAnnotations,
  addAnnotation,
  updateAnnotation,
  setDashboardStats,
  setGuidelines,
  setBoundingBoxes,
  addBoundingBox,
  updateBoundingBox,
  removeBoundingBox,
  setSelectedBoxId,
  setIsDrawingBox,
  setAnnotationType,
  resetAnnotationState,
  resetAll,
} = annotatorSlice.actions;

// Selectors
export const selectTasks = (state) => state.annotator.tasks;
export const selectCurrentTask = (state) => state.annotator.currentTask;
export const selectDataItems = (state) => state.annotator.dataItems;
export const selectCurrentItem = (state) => state.annotator.currentItem;
export const selectCurrentItemIndex = (state) =>
  state.annotator.currentItemIndex;
export const selectLabelSchema = (state) => state.annotator.labelSchema;
export const selectSelectedLabels = (state) => state.annotator.selectedLabels;
export const selectAnnotations = (state) => state.annotator.annotations;
export const selectDashboardStats = (state) => state.annotator.dashboardStats;
export const selectGuidelines = (state) => state.annotator.guidelines;
export const selectLoading = (state) => state.annotator.loading;
export const selectError = (state) => state.annotator.error;

// Bounding box selectors
export const selectBoundingBoxes = (state) => state.annotator.boundingBoxes;
export const selectSelectedBoxId = (state) => state.annotator.selectedBoxId;
export const selectIsDrawingBox = (state) => state.annotator.isDrawingBox;
export const selectAnnotationType = (state) => state.annotator.annotationType;
export const selectSelectedBoundingBox = (state) => {
  return state.annotator.boundingBoxes.find(
    (box) => box.id === state.annotator.selectedBoxId,
  );
};

// Progress selector - đếm số item đã có annotation (labels hoặc bounding boxes)
export const selectProgress = (state) => {
  const { dataItems, annotations, boundingBoxes } = state.annotator;
  if (dataItems.length === 0) return 0;
  const annotatedIds = new Set([
    ...annotations.map((a) => a.itemId),
    ...dataItems
      .filter(
        (item) =>
          (item.selectedLabels && item.selectedLabels.length > 0) ||
          boundingBoxes.some((box) => box.itemId === item.id),
      )
      .map((item) => item.id),
  ]);
  return Math.round((annotatedIds.size / dataItems.length) * 100);
};

export default annotatorSlice.reducer;
