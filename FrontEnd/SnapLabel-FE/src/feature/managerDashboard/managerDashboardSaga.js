import { all, call, put, takeLatest } from "redux-saga/effects";
import {
  fetchAnnotatorProductivity,
  fetchAnnotatorQuality,
  fetchDashboardSummary,
  fetchProductivityTrend,
  fetchQualityOverview,
  fetchQualityTrend,
  fetchSlaCompliance,
  fetchSlaTrend,
  fetchTeamProductivity,
  normalizeDashboardTrendParams,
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

const sortByPeriodLabel = (rows) =>
  [...safeList(rows)].sort((a, b) =>
    String(a?.periodLabel || "").localeCompare(String(b?.periodLabel || ""), undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );

const resolveAnnotatorKey = (row, projectIndex, rowIndex) => {
  const annotatorId = Number(row?.annotatorId);
  if (Number.isFinite(annotatorId)) return `annotator:id:${annotatorId}`;

  const annotatorEmail = String(row?.annotatorEmail || "")
    .trim()
    .toLowerCase();
  if (annotatorEmail) return `annotator:email:${annotatorEmail}`;

  const annotatorName = String(row?.annotatorName || "")
    .trim()
    .toLowerCase();
  if (annotatorName) return `annotator:name:${annotatorName}`;

  return `annotator:unknown:${projectIndex}:${rowIndex}`;
};

const resolveSlaUserKey = (row, projectIndex, rowIndex) => {
  const userId = Number(row?.userId);
  if (Number.isFinite(userId)) return `sla-user:id:${userId}`;

  const userEmail = String(row?.userEmail || "")
    .trim()
    .toLowerCase();
  if (userEmail) return `sla-user:email:${userEmail}`;

  const userName = String(row?.userName || "")
    .trim()
    .toLowerCase();
  if (userName) return `sla-user:name:${userName}`;

  return `sla-user:unknown:${projectIndex}:${rowIndex}`;
};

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

const mergeAnnotatorQuality = (qualityRowsByProject) => {
  const merged = new Map();

  safeList(qualityRowsByProject).forEach((rows, projectIndex) => {
    safeList(rows).forEach((row, rowIndex) => {
      const key = resolveAnnotatorKey(row, projectIndex, rowIndex);
      const existing = merged.get(key) || {
        annotatorId: row?.annotatorId ?? null,
        annotatorName: row?.annotatorName || "",
        annotatorEmail: row?.annotatorEmail || "",
        totalReviewed: 0,
        approvedCount: 0,
        rejectedCount: 0,
      };

      existing.totalReviewed += toNumber(row?.totalReviewed);
      existing.approvedCount += toNumber(row?.approvedCount);
      existing.rejectedCount += toNumber(row?.rejectedCount);

      if (!existing.annotatorName && row?.annotatorName) {
        existing.annotatorName = row.annotatorName;
      }
      if (!existing.annotatorEmail && row?.annotatorEmail) {
        existing.annotatorEmail = row.annotatorEmail;
      }
      if (
        (existing.annotatorId === null || existing.annotatorId === undefined) &&
        row?.annotatorId !== null &&
        row?.annotatorId !== undefined
      ) {
        existing.annotatorId = row.annotatorId;
      }

      merged.set(key, existing);
    });
  });

  return [...merged.values()]
    .map((row) => ({
      ...row,
      approvalRate: toPercent(row.approvedCount, row.totalReviewed),
      rejectionRate: toPercent(row.rejectedCount, row.totalReviewed),
    }))
    .sort((a, b) => toNumber(b.totalReviewed) - toNumber(a.totalReviewed));
};

const mergeAnnotatorProductivity = (productivityRowsByProject) => {
  const merged = new Map();

  safeList(productivityRowsByProject).forEach((rows, projectIndex) => {
    safeList(rows).forEach((row, rowIndex) => {
      const key = resolveAnnotatorKey(row, projectIndex, rowIndex);
      const existing = merged.get(key) || {
        annotatorId: row?.annotatorId ?? null,
        annotatorName: row?.annotatorName || "",
        annotatorEmail: row?.annotatorEmail || "",
        totalTasks: 0,
        completedTasks: 0,
        totalAnnotations: 0,
        totalTimeSpentSeconds: 0,
        annotationsPerDay: 0,
      };

      existing.totalTasks += toNumber(row?.totalTasks);
      existing.completedTasks += toNumber(row?.completedTasks);
      existing.totalAnnotations += toNumber(row?.totalAnnotations);
      existing.totalTimeSpentSeconds += toNumber(row?.totalTimeSpentSeconds);
      existing.annotationsPerDay += toNumber(row?.annotationsPerDay);

      if (!existing.annotatorName && row?.annotatorName) {
        existing.annotatorName = row.annotatorName;
      }
      if (!existing.annotatorEmail && row?.annotatorEmail) {
        existing.annotatorEmail = row.annotatorEmail;
      }
      if (
        (existing.annotatorId === null || existing.annotatorId === undefined) &&
        row?.annotatorId !== null &&
        row?.annotatorId !== undefined
      ) {
        existing.annotatorId = row.annotatorId;
      }

      merged.set(key, existing);
    });
  });

  return [...merged.values()]
    .map((row) => ({
      ...row,
      avgTimePerAnnotationSeconds:
        row.totalAnnotations > 0
          ? row.totalTimeSpentSeconds / row.totalAnnotations
          : 0,
      taskCompletionRate: toPercent(row.completedTasks, row.totalTasks),
    }))
    .sort((a, b) => toNumber(b.totalAnnotations) - toNumber(a.totalAnnotations));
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

const mergeSlaUserRows = (rowsByProject) => {
  const merged = new Map();

  safeList(rowsByProject).forEach((rows, projectIndex) => {
    safeList(rows).forEach((row, rowIndex) => {
      const key = resolveSlaUserKey(row, projectIndex, rowIndex);
      const existing = merged.get(key) || {
        userId: row?.userId ?? null,
        userName: row?.userName || "",
        userEmail: row?.userEmail || "",
        totalTasks: 0,
        onTimeTasks: 0,
        lateTasks: 0,
      };

      existing.totalTasks += toNumber(row?.totalTasks);
      existing.onTimeTasks += toNumber(row?.onTimeTasks);
      existing.lateTasks += toNumber(row?.lateTasks);

      if (!existing.userName && row?.userName) {
        existing.userName = row.userName;
      }
      if (!existing.userEmail && row?.userEmail) {
        existing.userEmail = row.userEmail;
      }
      if (
        (existing.userId === null || existing.userId === undefined) &&
        row?.userId !== null &&
        row?.userId !== undefined
      ) {
        existing.userId = row.userId;
      }

      merged.set(key, existing);
    });
  });

  return [...merged.values()]
    .map((row) => ({
      ...row,
      onTimeRate: toPercent(row.onTimeTasks, row.totalTasks),
      lateRate: toPercent(row.lateTasks, row.totalTasks),
    }))
    .sort((a, b) => toNumber(b.totalTasks) - toNumber(a.totalTasks));
};

const mergeSlaCompliance = (slaRows) => {
  const totalTasks = safeList(slaRows).reduce(
    (sum, row) => sum + toNumber(row?.totalTasks),
    0,
  );
  const onTimeTasks = safeList(slaRows).reduce(
    (sum, row) => sum + toNumber(row?.onTimeTasks),
    0,
  );
  const lateTasks = safeList(slaRows).reduce(
    (sum, row) => sum + toNumber(row?.lateTasks),
    0,
  );

  return {
    totalTasks,
    onTimeTasks,
    lateTasks,
    onTimeRate: toPercent(onTimeTasks, totalTasks),
    lateRate: toPercent(lateTasks, totalTasks),
    annotatorSla: mergeSlaUserRows(safeList(slaRows).map((row) => row?.annotatorSla)),
    reviewerSla: mergeSlaUserRows(safeList(slaRows).map((row) => row?.reviewerSla)),
  };
};

const mergeQualityTrend = (trendRowsByProject) => {
  const merged = new Map();

  safeList(trendRowsByProject).forEach((rows) => {
    safeList(rows).forEach((row) => {
      const periodLabel = String(row?.periodLabel || "").trim() || "-";
      const existing = merged.get(periodLabel) || {
        periodLabel,
        totalReviewed: 0,
        approvedCount: 0,
        rejectedCount: 0,
      };

      existing.totalReviewed += toNumber(row?.totalReviewed);
      existing.approvedCount += toNumber(row?.approvedCount);
      existing.rejectedCount += toNumber(row?.rejectedCount);
      merged.set(periodLabel, existing);
    });
  });

  return sortByPeriodLabel(
    [...merged.values()].map((row) => ({
      ...row,
      approvalRate: toPercent(row.approvedCount, row.totalReviewed),
    })),
  );
};

const mergeProductivityTrend = (trendRowsByProject) => {
  const merged = new Map();

  safeList(trendRowsByProject).forEach((rows) => {
    safeList(rows).forEach((row) => {
      const periodLabel = String(row?.periodLabel || "").trim() || "-";
      const existing = merged.get(periodLabel) || {
        periodLabel,
        totalAnnotations: 0,
        totalTimeSpentSeconds: 0,
      };

      existing.totalAnnotations += toNumber(row?.totalAnnotations);
      existing.totalTimeSpentSeconds += toNumber(row?.totalTimeSpentSeconds);
      merged.set(periodLabel, existing);
    });
  });

  return sortByPeriodLabel(
    [...merged.values()].map((row) => ({
      ...row,
      avgTimePerAnnotationSeconds:
        row.totalAnnotations > 0
          ? row.totalTimeSpentSeconds / row.totalAnnotations
          : 0,
    })),
  );
};

const mergeSlaTrend = (trendRowsByProject) => {
  const merged = new Map();

  safeList(trendRowsByProject).forEach((rows) => {
    safeList(rows).forEach((row) => {
      const periodLabel = String(row?.periodLabel || "").trim() || "-";
      const existing = merged.get(periodLabel) || {
        periodLabel,
        totalTasks: 0,
        onTimeTasks: 0,
        lateTasks: 0,
      };

      existing.totalTasks += toNumber(row?.totalTasks);
      existing.onTimeTasks += toNumber(row?.onTimeTasks);
      existing.lateTasks += toNumber(row?.lateTasks);
      merged.set(periodLabel, existing);
    });
  });

  return sortByPeriodLabel(
    [...merged.values()].map((row) => ({
      ...row,
      onTimeRate: toPercent(row.onTimeTasks, row.totalTasks),
    })),
  );
};

function* runCallback(callback, payload) {
  if (typeof callback === "function") {
    yield call(callback, payload);
  }
}

function* fetchProjectDashboardBundle(projectId, trendFilter) {
  const [
    summary,
    qualityOverview,
    annotatorQuality,
    annotatorProductivity,
    teamProductivity,
    slaCompliance,
    qualityTrend,
    productivityTrend,
    slaTrend,
  ] = yield all([
    call(fetchDashboardSummary, projectId),
    call(fetchQualityOverview, projectId),
    call(fetchAnnotatorQuality, projectId),
    call(fetchAnnotatorProductivity, projectId),
    call(fetchTeamProductivity, projectId),
    call(fetchSlaCompliance, projectId),
    call(fetchQualityTrend, projectId, trendFilter.period, trendFilter.range),
    call(fetchProductivityTrend, projectId, trendFilter.period, trendFilter.range),
    call(fetchSlaTrend, projectId, trendFilter.period, trendFilter.range),
  ]);

  return {
    projectId,
    summary: summary || null,
    qualityOverview: qualityOverview || null,
    annotatorQuality: safeList(annotatorQuality),
    annotatorProductivity: safeList(annotatorProductivity),
    teamProductivity: teamProductivity || null,
    slaCompliance: slaCompliance || null,
    qualityTrend: safeList(qualityTrend),
    productivityTrend: safeList(productivityTrend),
    slaTrend: safeList(slaTrend),
  };
}

const buildDashboardPayloadFromBundles = (projectIds, bundles, trendFilter) => {
  const projectBreakdown = safeList(bundles).map((bundle) => ({
    projectId: Number(bundle?.projectId),
    summary: bundle?.summary || null,
    qualityOverview: bundle?.qualityOverview || null,
    teamProductivity: bundle?.teamProductivity || null,
    slaCompliance: bundle?.slaCompliance || null,
  }));

  if (bundles.length === 1) {
    const bundle = bundles[0] || {};
    return {
      projectId: projectIds[0],
      projectIds,
      trendPeriod: trendFilter.period,
      trendRange: trendFilter.range,
      summary: bundle.summary || null,
      qualityOverview: bundle.qualityOverview || null,
      annotatorQuality: safeList(bundle.annotatorQuality),
      annotatorProductivity: safeList(bundle.annotatorProductivity),
      teamProductivity: bundle.teamProductivity || null,
      slaCompliance: bundle.slaCompliance || null,
      projectBreakdown,
      qualityTrend: safeList(bundle.qualityTrend),
      productivityTrend: safeList(bundle.productivityTrend),
      slaTrend: safeList(bundle.slaTrend),
    };
  }

  const qualityOverview = mergeQualityOverview(
    bundles.map((bundle) => bundle?.qualityOverview || bundle?.summary?.qualityOverview),
  );
  const teamProductivity = mergeTeamProductivity(
    bundles.map((bundle) => bundle?.teamProductivity || bundle?.summary?.teamProductivity),
  );
  const slaCompliance = mergeSlaCompliance(
    bundles.map((bundle) => bundle?.slaCompliance || bundle?.summary?.slaCompliance),
  );

  return {
    projectId: null,
    projectIds,
    trendPeriod: trendFilter.period,
    trendRange: trendFilter.range,
    summary: {
      qualityOverview,
      teamProductivity,
      slaCompliance: {
        totalTasks: slaCompliance.totalTasks,
        onTimeTasks: slaCompliance.onTimeTasks,
        lateTasks: slaCompliance.lateTasks,
        onTimeRate: slaCompliance.onTimeRate,
        lateRate: slaCompliance.lateRate,
      },
    },
    qualityOverview,
    annotatorQuality: mergeAnnotatorQuality(
      bundles.map((bundle) => bundle?.annotatorQuality),
    ),
    annotatorProductivity: mergeAnnotatorProductivity(
      bundles.map((bundle) => bundle?.annotatorProductivity),
    ),
    teamProductivity,
    slaCompliance,
    projectBreakdown,
    qualityTrend: mergeQualityTrend(bundles.map((bundle) => bundle?.qualityTrend)),
    productivityTrend: mergeProductivityTrend(
      bundles.map((bundle) => bundle?.productivityTrend),
    ),
    slaTrend: mergeSlaTrend(bundles.map((bundle) => bundle?.slaTrend)),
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

  const trendFilter = normalizeDashboardTrendParams({
    period: payload.trendPeriod,
    range: payload.trendRange,
  });

  try {
    const bundles = yield all(
      projectIds.map((id) => call(fetchProjectDashboardBundle, id, trendFilter)),
    );

    const nextStatePayload = buildDashboardPayloadFromBundles(
      projectIds,
      bundles,
      trendFilter,
    );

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
