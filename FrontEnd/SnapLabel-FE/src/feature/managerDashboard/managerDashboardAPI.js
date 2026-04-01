import { apiClient } from "../../constant/common";

const unwrapResponse = (response) => response?.data?.data ?? response?.data ?? null;

const buildDashboardBasePath = (projectId) => `/projects/${projectId}/dashboard`;

const getDashboardData = async (path, config = undefined) => {
  const response = await apiClient().get(path, config);
  return unwrapResponse(response);
};

export const fetchDashboardSummary = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/summary`);
};

export const fetchQualityOverview = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/quality-overview`);
};

export const fetchTeamProductivity = async (projectId) => {
  return getDashboardData(`${buildDashboardBasePath(projectId)}/team/productivity`);
};
