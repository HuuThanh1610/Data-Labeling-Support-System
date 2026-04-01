import { createSlice } from "@reduxjs/toolkit";

const toFiniteNumber = (value, fallback) => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeProjectIds = (value) =>
  (Array.isArray(value) ? value : [])
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));

const createEmptyDashboardData = () => ({
  summary: null,
  qualityOverview: null,
  teamProductivity: null,
  projectBreakdown: [],
});

const createInitialState = () => ({
  loading: false,
  refreshing: false,
  error: null,
  activeProjectId: null,
  activeProjectIds: [],
  lastUpdatedAt: null,
  data: createEmptyDashboardData(),
});

const initialState = createInitialState();

const managerDashboardSlice = createSlice({
  name: "managerDashboard",
  initialState,
  reducers: {
    fetchManagerDashboardRequest: (state, action) => {
      const payload = action.payload || {};
      const silent = Boolean(payload.silent);

      if (silent) {
        state.refreshing = true;
      } else {
        state.loading = true;
      }

      state.error = null;

      const projectId = toFiniteNumber(payload.projectId, null);
      const projectIds = normalizeProjectIds(payload.projectIds);

      if (projectIds.length > 0) {
        state.activeProjectIds = projectIds;
        state.activeProjectId = projectIds.length === 1 ? projectIds[0] : null;
      } else if (projectId !== null) {
        state.activeProjectId = projectId;
        state.activeProjectIds = [projectId];
      }
    },
    fetchManagerDashboardSuccess: (state, action) => {
      const payload = action.payload || {};
      state.loading = false;
      state.refreshing = false;
      state.error = null;
      const projectIds = normalizeProjectIds(payload.projectIds);
      if (projectIds.length > 0) {
        state.activeProjectIds = projectIds;
      }
      state.activeProjectId =
        toFiniteNumber(
          payload.projectId,
          projectIds.length === 1 ? projectIds[0] : null,
        ) ?? null;
      state.lastUpdatedAt = new Date().toISOString();
      state.data = {
        summary: payload.summary || null,
        qualityOverview: payload.qualityOverview || null,
        teamProductivity: payload.teamProductivity || null,
        projectBreakdown: Array.isArray(payload.projectBreakdown)
          ? payload.projectBreakdown
          : [],
      };
    },
    fetchManagerDashboardFailure: (state, action) => {
      state.loading = false;
      state.refreshing = false;
      state.error = action.payload || "Failed to load manager dashboard";
    },
    clearManagerDashboardState: () => createInitialState(),
  },
});

export const {
  fetchManagerDashboardRequest,
  fetchManagerDashboardSuccess,
  fetchManagerDashboardFailure,
  clearManagerDashboardState,
} = managerDashboardSlice.actions;

export default managerDashboardSlice.reducer;
