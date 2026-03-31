import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import useRealtimeRefresh from "../../hooks/useRealtimeRefresh";
import { fetchProjectsRequest } from "../../feature/project/projectSlice";
import { fetchManagerDashboardRequest } from "../../feature/managerDashboard/managerDashboardSlice";
import { ManagerDashboardLoadingSkeleton } from "./components/ManagerFlowSkeletons";

const TREND_PERIOD_OPTIONS = ["DAY", "WEEK", "MONTH"];
const TREND_RANGE_OPTIONS = [7, 14, 30, 60, 90, 180, 365];

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const safeList = (value) => (Array.isArray(value) ? value : []);

const formatNumber = (value) => toNumber(value).toLocaleString();
const formatPercent = (value) => `${toNumber(value).toFixed(1)}%`;
const formatSeconds = (value) => `${toNumber(value).toFixed(1)}s`;

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
};

const getPendingReviewCount = (totalAnnotations, approvedCount, rejectedCount) =>
  Math.max(toNumber(totalAnnotations) - toNumber(approvedCount) - toNumber(rejectedCount), 0);

const hasPositiveValues = (rows, keys) =>
  safeList(rows).some((row) => safeList(keys).some((key) => toNumber(row?.[key]) > 0));

const trendTooltipFormatter = (value, name) => {
  const normalizedName = String(name || "").toLowerCase();
  if (normalizedName.includes("rate")) return [formatPercent(value), name];
  if (normalizedName.includes("time")) return [formatSeconds(value), name];
  return [formatNumber(value), name];
};

const formatUserName = (row, fallbackLabel = "User") => {
  if (row?.userName) return row.userName;
  if (row?.annotatorName) return row.annotatorName;
  if (row?.userEmail) return row.userEmail;
  if (row?.annotatorEmail) return row.annotatorEmail;
  const id = Number(row?.userId ?? row?.annotatorId);
  return Number.isFinite(id) ? `${fallbackLabel} #${id}` : fallbackLabel;
};

const toShortLabel = (value, maxLength = 18) => {
  const text = String(value || "-");
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(maxLength - 1, 1))}\u2026`;
};

function MetricCard({ title, value, subtitle }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-[0.1em] text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
      {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
    </div>
  );
}

function EmptyChart({ message = "No data available" }) {
  return (
    <div className="mt-4 rounded-lg border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

function DonutCard({ title, subtitle, data, colors }) {
  const baseData = useMemo(() => safeList(data), [data]);
  const nonZeroData = useMemo(
    () => baseData.filter((item) => toNumber(item?.value) > 0),
    [baseData],
  );
  const colorByName = useMemo(() => {
    const map = new Map();
    baseData.forEach((item, index) => {
      map.set(item?.name, colors[index % colors.length]);
    });
    return map;
  }, [baseData, colors]);

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{subtitle}</p>

      {!nonZeroData.length ? (
        <EmptyChart />
      ) : (
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZeroData}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={95}
                paddingAngle={3}
              >
                {nonZeroData.map((entry, index) => (
                  <Cell
                    key={`${entry.name}-${index}`}
                    fill={colorByName.get(entry?.name) || colors[index % colors.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${formatNumber(value)}`, name]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "13px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {baseData.length ? (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
          {baseData.map((item, index) => (
            <div key={item.name} className="flex items-center gap-2 text-xs text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: colorByName.get(item?.name) || colors[index % colors.length],
                }}
              />
              <span>
                {item.name}: {formatNumber(item.value)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {subtitle ? <p className="text-sm text-slate-600">{subtitle}</p> : null}
    </div>
  );
}
function ManagerDashboardPage() {
  const dispatch = useDispatch();
  const [trendPeriod, setTrendPeriod] = useState("DAY");
  const [trendRange, setTrendRange] = useState(30);

  const { projects, loading: projectsLoading, error: projectsError } = useSelector(
    (state) => state.project,
  );
  const { loading, refreshing, error, lastUpdatedAt, data: dashboardData } = useSelector(
    (state) => state.managerDashboard,
  );

  const projectList = useMemo(() => safeList(projects), [projects]);
  const allProjectIds = useMemo(
    () =>
      projectList
        .map((project) => Number(project?.id))
        .filter((projectId) => Number.isFinite(projectId)),
    [projectList],
  );
  const allProjectIdsKey = useMemo(() => allProjectIds.join(","), [allProjectIds]);

  useEffect(() => {
    dispatch(fetchProjectsRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!allProjectIds.length) return;
    dispatch(
      fetchManagerDashboardRequest({
        projectIds: allProjectIds,
        trendPeriod,
        trendRange,
      }),
    );
  }, [dispatch, allProjectIdsKey, trendPeriod, trendRange]);

  useRealtimeRefresh({
    topics: [
      "/topic/projects/updates",
      "/topic/annotator-tasks/refresh",
      "/topic/review-tasks/refresh",
    ],
    enabled: allProjectIds.length > 0,
    debounceMs: 900,
    onRefresh: () => {
      if (!allProjectIds.length) return;
      dispatch(
        fetchManagerDashboardRequest({
          projectIds: allProjectIds,
          trendPeriod,
          trendRange,
          silent: true,
        }),
      );
    },
  });

  const handleRefresh = () => {
    if (!allProjectIds.length) return;
    dispatch(
      fetchManagerDashboardRequest({
        projectIds: allProjectIds,
        trendPeriod,
        trendRange,
        silent: true,
      }),
    );
  };

  const summaryQuality = dashboardData?.summary?.qualityOverview || null;
  const summaryTeamProductivity = dashboardData?.summary?.teamProductivity || null;
  const summarySla = dashboardData?.summary?.slaCompliance || null;

  const qualityOverview = dashboardData?.qualityOverview || summaryQuality || {};
  const teamProductivity = dashboardData?.teamProductivity || summaryTeamProductivity || {};
  const slaCompliance = dashboardData?.slaCompliance || summarySla || {};

  const summaryCards = useMemo(
    () => [
      {
        title: "Annotation tasks",
        value: formatNumber(teamProductivity?.totalTasks),
        subtitle: `${formatNumber(teamProductivity?.completedTasks)} / ${formatNumber(
          teamProductivity?.totalTasks,
        )} items`,
      },
      {
        title: "Completed tasks",
        value: formatNumber(teamProductivity?.completedTasks),
        subtitle: `out of ${formatNumber(teamProductivity?.totalTasks)} total`,
      },
      {
        title: "Total annotations",
        value: formatNumber(teamProductivity?.totalAnnotations),
        subtitle: "Across all annotation tasks",
      },
      {
        title: "Avg time/annotation",
        value: formatSeconds(teamProductivity?.avgTimePerAnnotationSeconds),
        subtitle: `${formatNumber(teamProductivity?.totalTimeSpentSeconds)}s total`,
      },
      {
        title: "Task completion",
        value: formatPercent(teamProductivity?.taskCompletionRate),
        subtitle: "Based on task completion",
      },
      {
        title: "Total reviewed",
        value: formatNumber(qualityOverview?.totalReviewed),
        subtitle: `${formatNumber(
          getPendingReviewCount(
            teamProductivity?.totalAnnotations,
            qualityOverview?.approvedCount,
            qualityOverview?.rejectedCount,
          ),
        )} pending review`,
      },
      {
        title: "Approved",
        value: formatNumber(qualityOverview?.approvedCount),
        subtitle: `Approval rate ${formatPercent(qualityOverview?.approvalRate)}`,
      },
      {
        title: "SLA on-time",
        value: formatNumber(slaCompliance?.onTimeTasks),
        subtitle: `On-time rate ${formatPercent(slaCompliance?.onTimeRate)}`,
      },
    ],
    [qualityOverview, slaCompliance, teamProductivity],
  );

  const pendingReviewCount = useMemo(
    () =>
      getPendingReviewCount(
        teamProductivity?.totalAnnotations,
        qualityOverview?.approvedCount,
        qualityOverview?.rejectedCount,
      ),
    [
      qualityOverview?.approvedCount,
      qualityOverview?.rejectedCount,
      teamProductivity?.totalAnnotations,
    ],
  );

  const reviewStatusChart = useMemo(
    () => [
      { name: "Approved", value: toNumber(qualityOverview?.approvedCount) },
      { name: "Need fix", value: toNumber(qualityOverview?.rejectedCount) },
      { name: "Pending review", value: pendingReviewCount },
    ],
    [pendingReviewCount, qualityOverview?.approvedCount, qualityOverview?.rejectedCount],
  );
  const breakdownByProjectId = useMemo(() => {
    const map = new Map();
    safeList(dashboardData?.projectBreakdown).forEach((row) => {
      const id = Number(row?.projectId);
      if (!Number.isFinite(id)) return;
      map.set(id, row);
    });
    return map;
  }, [dashboardData?.projectBreakdown]);

  const projectRows = useMemo(
    () =>
      projectList.map((project) => {
        const projectId = Number(project?.id);
        const breakdown = breakdownByProjectId.get(projectId) || {};
        const projectQuality = breakdown?.qualityOverview || {};
        const projectTeam = breakdown?.teamProductivity || {};

        return {
          projectId,
          projectName: project?.name || `Project #${projectId}`,
          taskCount: toNumber(projectTeam?.totalTasks),
          completedTasks: toNumber(projectTeam?.completedTasks),
          taskProgressRate: toNumber(projectTeam?.taskCompletionRate),
          reviewStats: {
            approved: toNumber(projectQuality?.approvedCount),
            rejected: toNumber(projectQuality?.rejectedCount),
            pending: getPendingReviewCount(
              projectTeam?.totalAnnotations,
              projectQuality?.approvedCount,
              projectQuality?.rejectedCount,
            ),
          },
        };
      }),
    [breakdownByProjectId, projectList],
  );

  const projectProgressRows = useMemo(
    () =>
      safeList(projectRows)
        .filter(
          (row) =>
            toNumber(row?.taskCount) > 0 ||
            toNumber(row?.completedTasks) > 0 ||
            toNumber(row?.taskProgressRate) > 0,
        )
        .sort((a, b) => toNumber(b?.taskCount) - toNumber(a?.taskCount)),
    [projectRows],
  );

  const projectProgressChartRows = useMemo(
    () =>
      safeList(projectProgressRows)
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(row?.projectName, 24),
          fullName: row?.projectName || "-",
          totalTasks: toNumber(row?.taskCount),
          completedTasks: toNumber(row?.completedTasks),
        })),
    [projectProgressRows],
  );

  const projectReviewChartRows = useMemo(
    () =>
      safeList(projectRows)
        .filter(
          (row) =>
            toNumber(row?.reviewStats?.approved) > 0 ||
            toNumber(row?.reviewStats?.rejected) > 0 ||
            toNumber(row?.reviewStats?.pending) > 0,
        )
        .sort(
          (a, b) =>
            toNumber(b?.reviewStats?.approved) +
            toNumber(b?.reviewStats?.rejected) +
            toNumber(b?.reviewStats?.pending) -
            (toNumber(a?.reviewStats?.approved) +
              toNumber(a?.reviewStats?.rejected) +
              toNumber(a?.reviewStats?.pending)),
        )
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(row?.projectName, 24),
          fullName: row?.projectName || "-",
          approved: toNumber(row?.reviewStats?.approved),
          rejected: toNumber(row?.reviewStats?.rejected),
          pending: toNumber(row?.reviewStats?.pending),
        })),
    [projectRows],
  );

  const annotatorQualityRows = useMemo(
    () =>
      safeList(dashboardData?.annotatorQuality).filter(
        (row) =>
          toNumber(row?.totalReviewed) > 0 ||
          toNumber(row?.approvedCount) > 0 ||
          toNumber(row?.rejectedCount) > 0,
      ),
    [dashboardData?.annotatorQuality],
  );

  const annotatorQualityChartRows = useMemo(
    () =>
      safeList(annotatorQualityRows)
        .sort((a, b) => toNumber(b?.totalReviewed) - toNumber(a?.totalReviewed))
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(formatUserName(row, "Annotator"), 22),
          approved: toNumber(row?.approvedCount),
          rejected: toNumber(row?.rejectedCount),
        })),
    [annotatorQualityRows],
  );

  const annotatorProductivityRows = useMemo(
    () =>
      safeList(dashboardData?.annotatorProductivity).filter(
        (row) =>
          toNumber(row?.totalTasks) > 0 ||
          toNumber(row?.completedTasks) > 0 ||
          toNumber(row?.totalAnnotations) > 0 ||
          toNumber(row?.totalTimeSpentSeconds) > 0,
      ),
    [dashboardData?.annotatorProductivity],
  );

  const annotatorProductivityChartRows = useMemo(
    () =>
      safeList(annotatorProductivityRows)
        .sort((a, b) => toNumber(b?.totalAnnotations) - toNumber(a?.totalAnnotations))
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(formatUserName(row, "Annotator"), 22),
          annotations: toNumber(row?.totalAnnotations),
          completedTasks: toNumber(row?.completedTasks),
        })),
    [annotatorProductivityRows],
  );

  const annotatorSlaRows = useMemo(
    () =>
      safeList(slaCompliance?.annotatorSla).filter(
        (row) =>
          toNumber(row?.totalTasks) > 0 ||
          toNumber(row?.onTimeTasks) > 0 ||
          toNumber(row?.lateTasks) > 0,
      ),
    [slaCompliance?.annotatorSla],
  );

  const annotatorSlaChartRows = useMemo(
    () =>
      safeList(annotatorSlaRows)
        .sort((a, b) => toNumber(b?.totalTasks) - toNumber(a?.totalTasks))
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(formatUserName(row, "Annotator"), 22),
          onTime: toNumber(row?.onTimeTasks),
          late: toNumber(row?.lateTasks),
        })),
    [annotatorSlaRows],
  );

  const reviewerSlaRows = useMemo(
    () =>
      safeList(slaCompliance?.reviewerSla).filter(
        (row) =>
          toNumber(row?.totalTasks) > 0 ||
          toNumber(row?.onTimeTasks) > 0 ||
          toNumber(row?.lateTasks) > 0,
      ),
    [slaCompliance?.reviewerSla],
  );

  const reviewerSlaChartRows = useMemo(
    () =>
      safeList(reviewerSlaRows)
        .sort((a, b) => toNumber(b?.totalTasks) - toNumber(a?.totalTasks))
        .slice(0, 10)
        .map((row) => ({
          label: toShortLabel(formatUserName(row, "Reviewer"), 22),
          onTime: toNumber(row?.onTimeTasks),
          late: toNumber(row?.lateTasks),
        })),
    [reviewerSlaRows],
  );

  const qualityTrendRows = useMemo(
    () =>
      safeList(dashboardData?.trends?.quality)
        .map((row) => ({
          periodLabel: row?.periodLabel || "-",
          approvedCount: toNumber(row?.approvedCount),
          rejectedCount: toNumber(row?.rejectedCount),
          approvalRate: toNumber(row?.approvalRate),
          totalReviewed: toNumber(row?.totalReviewed),
        }))
        .filter((row) => row.totalReviewed > 0 || row.approvedCount > 0 || row.rejectedCount > 0),
    [dashboardData?.trends?.quality],
  );

  const productivityTrendRows = useMemo(
    () =>
      safeList(dashboardData?.trends?.productivity)
        .map((row) => ({
          periodLabel: row?.periodLabel || "-",
          totalAnnotations: toNumber(row?.totalAnnotations),
          totalTimeSpentSeconds: toNumber(row?.totalTimeSpentSeconds),
          avgTimePerAnnotationSeconds: toNumber(row?.avgTimePerAnnotationSeconds),
        }))
        .filter((row) => row.totalAnnotations > 0 || row.totalTimeSpentSeconds > 0),
    [dashboardData?.trends?.productivity],
  );

  const slaTrendRows = useMemo(
    () =>
      safeList(dashboardData?.trends?.sla)
        .map((row) => ({
          periodLabel: row?.periodLabel || "-",
          onTimeTasks: toNumber(row?.onTimeTasks),
          lateTasks: toNumber(row?.lateTasks),
          onTimeRate: toNumber(row?.onTimeRate),
          totalTasks: toNumber(row?.totalTasks),
        }))
        .filter((row) => row.totalTasks > 0 || row.onTimeTasks > 0 || row.lateTasks > 0),
    [dashboardData?.trends?.sla],
  );

  const hasDashboardData = useMemo(() => {
    return Boolean(
      dashboardData?.summary ||
        dashboardData?.qualityOverview ||
        dashboardData?.teamProductivity ||
        dashboardData?.slaCompliance ||
        safeList(dashboardData?.projectBreakdown).length ||
        safeList(dashboardData?.annotatorQuality).length ||
        safeList(dashboardData?.annotatorProductivity).length ||
        safeList(dashboardData?.trends?.quality).length ||
        safeList(dashboardData?.trends?.productivity).length ||
        safeList(dashboardData?.trends?.sla).length,
    );
  }, [dashboardData]);

  const shouldShowSkeleton = useMemo(() => {
    if (projectsLoading) return true;
    if (!projectList.length) return false;
    if (error) return false;
    return !hasDashboardData;
  }, [projectsLoading, projectList.length, error, hasDashboardData]);

  if (shouldShowSkeleton) {
    return <ManagerDashboardLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Dashboard</p>
          <h1 className="text-3xl font-semibold text-slate-900">Manager Overview</h1>
          <p className="text-sm text-slate-600">Real-time summary for all accessible projects.</p>
          <p className="mt-1 text-xs text-slate-500">Last updated: {formatDateTime(lastUpdatedAt)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={trendPeriod}
            onChange={(event) => setTrendPeriod(String(event.target.value || "DAY").toUpperCase())}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            {TREND_PERIOD_OPTIONS.map((period) => (
              <option key={period} value={period}>
                {period}
              </option>
            ))}
          </select>

          <select
            value={trendRange}
            onChange={(event) => setTrendRange(toNumber(event.target.value) || 30)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            {TREND_RANGE_OPTIONS.map((range) => (
              <option key={range} value={range}>
                {range} periods
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || !allProjectIds.length}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh data"}
          </button>
        </div>
      </div>

      {projectsError ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Unable to refresh project list: {projectsError}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {!projectList.length && !projectsLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-6 text-sm text-slate-600">
          No project is currently available for dashboard data.
          <div className="mt-3">
            <Link
              to="/manager/projects"
              className="inline-flex rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              Open project management
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {summaryCards.map((card) => (
              <MetricCard
                key={card.title}
                title={card.title}
                value={card.value}
                subtitle={card.subtitle}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Project task progress</h2>
              <p className="mt-1 text-sm text-slate-600">Completion by project.</p>

              {!projectProgressChartRows.length ? (
                <EmptyChart message="No task data available" />
              ) : (
                <div className="mt-3 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={projectProgressChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="label"
                        interval={0}
                        height={52}
                        tickMargin={8}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={trendTooltipFormatter} />
                      <Legend />
                      <Bar dataKey="totalTasks" name="Total tasks" fill="#60a5fa" />
                      <Bar dataKey="completedTasks" name="Completed tasks" fill="#22c55e" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <DonutCard
              title="Review decisions"
              subtitle="Latest review state by annotation."
              data={reviewStatusChart}
              colors={["#16a34a", "#f97316", "#6366f1"]}
            />
          </div>

          <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Quality Snapshot</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <MetricCard title="Total annotations" value={formatNumber(teamProductivity?.totalAnnotations)} />
              <MetricCard title="Pending review" value={formatNumber(pendingReviewCount)} />
              <MetricCard title="Approved" value={formatNumber(qualityOverview?.approvedCount)} />
              <MetricCard title="Need fix" value={formatNumber(qualityOverview?.rejectedCount)} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Project Health</h2>
              <p className="text-xs text-slate-500">{projectRows.length} project(s)</p>
            </div>

            {!projectReviewChartRows.length ? (
              <div className="px-5 pb-5">
                <EmptyChart message="No project review data available" />
              </div>
            ) : (
              <div className="h-96 px-4 pb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={projectReviewChartRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="label"
                      interval={0}
                      height={52}
                      tickMargin={8}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={trendTooltipFormatter} />
                    <Legend />
                    <Bar dataKey="approved" name="Approved" stackId="review" fill="#16a34a" />
                    <Bar dataKey="rejected" name="Need fix" stackId="review" fill="#f97316" />
                    <Bar dataKey="pending" name="Pending review" stackId="review" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionTitle title="Annotator Quality" subtitle="Approval/rejection performance by annotator." />

              {!annotatorQualityChartRows.length ? (
                <EmptyChart message="No reviewed data available" />
              ) : (
                <div className="mt-3 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={annotatorQualityChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="label"
                        interval={0}
                        height={52}
                        tickMargin={8}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={trendTooltipFormatter} />
                      <Legend />
                      <Bar dataKey="approved" name="Approved" stackId="quality" fill="#16a34a" />
                      <Bar dataKey="rejected" name="Need fix" stackId="quality" fill="#f97316" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionTitle title="Annotator Productivity" subtitle="Output and speed by annotator." />

              {!annotatorProductivityChartRows.length ? (
                <EmptyChart message="No productivity data available" />
              ) : (
                <div className="mt-3 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={annotatorProductivityChartRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="label"
                        interval={0}
                        height={52}
                        tickMargin={8}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={trendTooltipFormatter} />
                      <Legend />
                      <Bar dataKey="annotations" name="Annotations" fill="#2563eb" />
                      <Bar dataKey="completedTasks" name="Completed tasks" fill="#22c55e" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <SectionTitle title="SLA Compliance" subtitle="On-time and late breakdown for annotator/reviewer tasks." />

            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              <MetricCard title="Total tasks" value={formatNumber(slaCompliance?.totalTasks)} />
              <MetricCard title="On-time" value={formatNumber(slaCompliance?.onTimeTasks)} />
              <MetricCard title="Late" value={formatNumber(slaCompliance?.lateTasks)} />
              <MetricCard title="On-time rate" value={formatPercent(slaCompliance?.onTimeRate)} />
              <MetricCard title="Late rate" value={formatPercent(slaCompliance?.lateRate)} />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="rounded-lg border border-slate-100 p-4">
                <h3 className="font-semibold text-slate-900">Annotator SLA</h3>
                {!annotatorSlaChartRows.length ? (
                  <EmptyChart message="No annotator SLA data available" />
                ) : (
                  <div className="mt-3 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={annotatorSlaChartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="label"
                          interval={0}
                          height={52}
                          tickMargin={8}
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={trendTooltipFormatter} />
                        <Legend />
                        <Bar dataKey="onTime" name="On-time" stackId="sla" fill="#22c55e" />
                        <Bar dataKey="late" name="Late" stackId="sla" fill="#ef4444" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 p-4">
                <h3 className="font-semibold text-slate-900">Reviewer SLA</h3>
                {!reviewerSlaChartRows.length ? (
                  <EmptyChart message="No reviewer SLA data available" />
                ) : (
                  <div className="mt-3 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reviewerSlaChartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="label"
                          interval={0}
                          height={52}
                          tickMargin={8}
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={trendTooltipFormatter} />
                        <Legend />
                        <Bar dataKey="onTime" name="On-time" stackId="sla" fill="#22c55e" />
                        <Bar dataKey="late" name="Late" stackId="sla" fill="#ef4444" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <SectionTitle title="Trend Analysis" subtitle={`Period: ${trendPeriod} | Range: ${trendRange}`} />

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
              <div className="rounded-lg border border-slate-100 p-4">
                <h3 className="font-semibold text-slate-900">Quality trend</h3>
                {!hasPositiveValues(qualityTrendRows, ["totalReviewed", "approvedCount", "rejectedCount"]) ? (
                  <EmptyChart />
                ) : (
                  <div className="mt-3 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={qualityTrendRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={trendTooltipFormatter} />
                        <Legend />
                        <Bar dataKey="approvedCount" name="Approved" fill="#16a34a" />
                        <Bar dataKey="rejectedCount" name="Need fix" fill="#f97316" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 p-4">
                <h3 className="font-semibold text-slate-900">Productivity trend</h3>
                {!hasPositiveValues(productivityTrendRows, ["totalAnnotations", "totalTimeSpentSeconds"]) ? (
                  <EmptyChart />
                ) : (
                  <div className="mt-3 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={productivityTrendRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                        <Tooltip formatter={trendTooltipFormatter} />
                        <Legend />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="totalAnnotations"
                          name="Annotations"
                          stroke="#2563eb"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="avgTimePerAnnotationSeconds"
                          name="Avg time/annotation"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 p-4">
                <h3 className="font-semibold text-slate-900">SLA trend</h3>
                {!hasPositiveValues(slaTrendRows, ["totalTasks", "onTimeTasks", "lateTasks"]) ? (
                  <EmptyChart />
                ) : (
                  <div className="mt-3 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={slaTrendRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11 }} />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 100]}
                          tickFormatter={(value) => `${toNumber(value)}%`}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip formatter={trendTooltipFormatter} />
                        <Legend />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="onTimeTasks"
                          name="On-time tasks"
                          stroke="#22c55e"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="lateTasks"
                          name="Late tasks"
                          stroke="#ef4444"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="onTimeRate"
                          name="On-time rate"
                          stroke="#6366f1"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ManagerDashboardPage;
