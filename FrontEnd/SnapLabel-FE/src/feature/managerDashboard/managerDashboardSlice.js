import { createSlice } from "@reduxjs/toolkit";

const DEFAULT_TREND_PERIOD = "DAY";
const DEFAULT_TREND_RANGE = 30;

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
  annotatorQuality: [],
  annotatorProductivity: [],
  teamProductivity: null,
  slaCompliance: null,
  projectBreakdown: [],
  trends: {
    quality: [],
    productivity: [],
    sla: [],
  },
});

const createInitialState = () => ({
  loading: false,
  refreshing: false,
  error: null,
  activeProjectId: null,
  activeProjectIds: [],
  trendFilter: {
    period: DEFAULT_TREND_PERIOD,
    range: DEFAULT_TREND_RANGE,
  },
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
      state.trendFilter = {
        period: String(payload.trendPeriod || state.trendFilter.period || DEFAULT_TREND_PERIOD)
          .toUpperCase(),
        range: toFiniteNumber(payload.trendRange, state.trendFilter.range || DEFAULT_TREND_RANGE),
      };
      state.lastUpdatedAt = new Date().toISOString();
      state.data = {
        summary: payload.summary || null,
        qualityOverview: payload.qualityOverview || null,
        annotatorQuality: Array.isArray(payload.annotatorQuality)
          ? payload.annotatorQuality
          : [],
        annotatorProductivity: Array.isArray(payload.annotatorProductivity)
          ? payload.annotatorProductivity
          : [],
        teamProductivity: payload.teamProductivity || null,
        slaCompliance: payload.slaCompliance || null,
        projectBreakdown: Array.isArray(payload.projectBreakdown)
          ? payload.projectBreakdown
          : [],
        trends: {
          quality: Array.isArray(payload.qualityTrend) ? payload.qualityTrend : [],
          productivity: Array.isArray(payload.productivityTrend)
            ? payload.productivityTrend
            : [],
          sla: Array.isArray(payload.slaTrend) ? payload.slaTrend : [],
        },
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
