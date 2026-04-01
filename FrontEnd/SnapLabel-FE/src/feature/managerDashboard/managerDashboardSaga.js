import { all, call, put, takeLatest } from "redux-saga/effects";
import {
  fetchDashboardSummary,
  fetchQualityOverview,
  fetchTeamProductivity,
} from "./managerDashboardAPI";
import {
  fetchManagerDashboardFailure,
  fetchManagerDashboardRequest,
  fetchManagerDashboardSuccess,
} from "./managerDashboardSlice";

const toErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toPercent = (numerator, denominator) => {
  const safeDenominator = toNumber(denominator);
  if (safeDenominator <= 0) return 0;
  return (toNumber(numerator) / safeDenominator) * 100;
};

const safeList = (value) => (Array.isArray(value) ? value : []);

const normalizeProjectIds = (value) =>
  safeList(value)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));

const mergeQualityOverview = (overviewRows) => {
  const totalReviewed = safeList(overviewRows).reduce(
    (sum, row) => sum + toNumber(row?.totalReviewed),
    0,
  );
  const approvedCount = safeList(overviewRows).reduce(
    (sum, row) => sum + toNumber(row?.approvedCount),
    0,
  );
  const rejectedCount = safeList(overviewRows).reduce(
    (sum, row) => sum + toNumber(row?.rejectedCount),
    0,
  );

  return {
    totalReviewed,
    approvedCount,
    rejectedCount,
    approvalRate: toPercent(approvedCount, totalReviewed),
    rejectionRate: toPercent(rejectedCount, totalReviewed),
  };
};

const mergeTeamProductivity = (teamRows) => {
  const totalTasks = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.totalTasks),
    0,
  );
  const completedTasks = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.completedTasks),
    0,
  );
  const totalAnnotations = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.totalAnnotations),
    0,
  );
  const totalTimeSpentSeconds = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.totalTimeSpentSeconds),
    0,
  );
  const annotationsPerDay = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.annotationsPerDay),
    0,
  );
  const totalAnnotators = safeList(teamRows).reduce(
    (sum, row) => sum + toNumber(row?.totalAnnotators),
    0,
  );

  return {
    totalAnnotators,
    totalTasks,
    completedTasks,
    totalAnnotations,
    totalTimeSpentSeconds,
    avgTimePerAnnotationSeconds:
      totalAnnotations > 0 ? totalTimeSpentSeconds / totalAnnotations : 0,
    annotationsPerDay,
    taskCompletionRate: toPercent(completedTasks, totalTasks),
  };
};

function* runCallback(callback, payload) {
  if (typeof callback === "function") {
    yield call(callback, payload);
  }
}

function* fetchProjectDashboardBundle(projectId) {
  const [summary, qualityOverview, teamProductivity] = yield all([
    call(fetchDashboardSummary, projectId),
    call(fetchQualityOverview, projectId),
    call(fetchTeamProductivity, projectId),
  ]);

  return {
    projectId,
    summary: summary || null,
    qualityOverview: qualityOverview || null,
    teamProductivity: teamProductivity || null,
  };
}

const buildDashboardPayloadFromBundles = (projectIds, bundles) => {
  const projectBreakdown = safeList(bundles).map((bundle) => ({
    projectId: Number(bundle?.projectId),
    summary: bundle?.summary || null,
    qualityOverview: bundle?.qualityOverview || null,
    teamProductivity: bundle?.teamProductivity || null,
  }));

  if (bundles.length === 1) {
    const bundle = bundles[0] || {};
    return {
      projectId: projectIds[0],
      projectIds,
      summary: bundle.summary || null,
      qualityOverview: bundle.qualityOverview || null,
      teamProductivity: bundle.teamProductivity || null,
      projectBreakdown,
    };
  }

  const qualityOverview = mergeQualityOverview(
    bundles.map((bundle) => bundle?.qualityOverview || bundle?.summary?.qualityOverview),
  );
  const teamProductivity = mergeTeamProductivity(
    bundles.map((bundle) => bundle?.teamProductivity || bundle?.summary?.teamProductivity),
  );

  return {
    projectId: null,
    projectIds,
    summary: {
      qualityOverview,
      teamProductivity,
    },
    qualityOverview,
    teamProductivity,
    projectBreakdown,
  };
};

function* fetchManagerDashboardSaga(action) {
  const payload = action.payload || {};
  const onSuccess = payload.onSuccess;
  const onError = payload.onError;

  const explicitProjectIds = normalizeProjectIds(payload.projectIds);
  const projectId = Number(payload.projectId);
  const projectIds =
    explicitProjectIds.length > 0
      ? explicitProjectIds
      : Number.isFinite(projectId)
        ? [projectId]
        : [];

  if (projectIds.length === 0) {
    const message = "Missing project ids for dashboard";
    yield put(fetchManagerDashboardFailure(message));
    yield* runCallback(onError, message);
    return;
  }

  try {
    const bundles = yield all(projectIds.map((id) => call(fetchProjectDashboardBundle, id)));
    const nextStatePayload = buildDashboardPayloadFromBundles(projectIds, bundles);

    yield put(fetchManagerDashboardSuccess(nextStatePayload));
    yield* runCallback(onSuccess, nextStatePayload);
  } catch (error) {
    const message = toErrorMessage(error, "Failed to load manager dashboard");
    yield put(fetchManagerDashboardFailure(message));
    yield* runCallback(onError, message);
  }
}

export function* watchManagerDashboard() {
  yield takeLatest(fetchManagerDashboardRequest.type, fetchManagerDashboardSaga);
}
