import { apiClient } from "../../constant/common";

const VALID_TREND_PERIODS = ["DAY", "WEEK", "MONTH"];
const DEFAULT_TREND_PERIOD = "DAY";
const DEFAULT_TREND_RANGE = 30;
const MIN_TREND_RANGE = 1;
const MAX_TREND_RANGE = 365;

const unwrapResponse = (response) => response?.data?.data ?? response?.data ?? null;

const normalizeTrendPeriod = (period) => {
  const normalized = String(period || DEFAULT_TREND_PERIOD)
    .trim()
    .toUpperCase();
  return VALID_TREND_PERIODS.includes(normalized)
    ? normalized
    : DEFAULT_TREND_PERIOD;
};

const normalizeTrendRange = (range) => {
  const parsed = Number(range);
  if (!Number.isFinite(parsed)) return DEFAULT_TREND_RANGE;
  return Math.min(MAX_TREND_RANGE, Math.max(MIN_TREND_RANGE, Math.trunc(parsed)));
};

const buildDashboardBasePath = (projectId) => `/projects/${projectId}/dashboard`;

const getDashboardData = async (path, config = undefined) => {
  const response = await apiClient().get(path, config);
  return unwrapResponse(response);
};

export const normalizeDashboardTrendParams = ({ period, range } = {}) => ({
  period: normalizeTrendPeriod(period),
  range: normalizeTrendRange(range),
});

export const fetchDashboardSummary = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/summary`);
};

export const fetchQualityOverview = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/quality-overview`);
};

export const fetchAnnotatorQuality = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/annotators/quality`);
};

export const fetchAnnotatorProductivity = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/annotators/productivity`);
};

export const fetchTeamProductivity = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/team/productivity`);
};

export const fetchSlaCompliance = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/sla`);
};

export const fetchQualityTrend = async (projectId, period, range) => {
  const normalized = normalizeDashboardTrendParams({ period, range });
  return getDashboardData(`${buildDashboardBasePath(projectId)}/trends/quality`, {
    params: {
      period: normalized.period,
      range: normalized.range,
    },
  });
};

export const fetchProductivityTrend = async (projectId, period, range) => {
  const normalized = normalizeDashboardTrendParams({ period, range });
  return getDashboardData(`${buildDashboardBasePath(projectId)}/trends/productivity`, {
    params: {
      period: normalized.period,
      range: normalized.range,
    },
  });
};

export const fetchSlaTrend = async (projectId, period, range) => {
  const normalized = normalizeDashboardTrendParams({ period, range });
  return getDashboardData(`${buildDashboardBasePath(projectId)}/trends/sla`, {
    params: {
      period: normalized.period,
      range: normalized.range,
    },
  });
};
