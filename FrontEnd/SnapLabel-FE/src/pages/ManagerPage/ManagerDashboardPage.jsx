import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { apiClient } from "../../constant/common";
import useRealtimeRefresh from "../../hooks/useRealtimeRefresh";
import { ManagerDashboardLoadingSkeleton } from "./components/ManagerFlowSkeletons";

const TASK_STATUSES = [
  "ASSIGNED",
  "IN_PROGRESS",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
];

const TASK_STATUS_LABELS = {
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ARCHIVED: "Archived",
};

const PROJECT_STATUS_STYLES = {
  DRAFT: "bg-slate-50 text-slate-700 border-slate-200",
  ACTIVE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ARCHIVED: "bg-amber-50 text-amber-700 border-amber-200",
};

const EMPTY_REVIEW_STATS = {
  totalAnnotations: 0,
  pendingReview: 0,
  approved: 0,
  rejected: 0,
  needFix: 0,
  reviewCompletionRate: 0,
};

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const formatPercent = (value) => `${toNumber(value).toFixed(1)}%`;

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
};

const extractData = (response) => response?.data?.data ?? response?.data ?? null;

const getErrorMessage = (error, fallbackMessage) =>
  error?.response?.data?.message || error?.message || fallbackMessage;

const safeList = (value) => (Array.isArray(value) ? value : []);

const fetchAllTasksByProject = async (client, projectId) => {
  const allTasks = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const response = await client.get(`/tasks/projects/${projectId}`, {
      params: {
        page,
        size: 200,
        sortBy: "id",
        sortDir: "ASC",
      },
    });
    const payload = extractData(response) || {};
    allTasks.push(...safeList(payload.content));
    totalPages = Math.max(1, toNumber(payload.totalPages) || 1);
    page += 1;
  }

  return allTasks;
};

const fetchProjectErrorStats = async (client, projectId) => {
  try {
    const response = await client.get(`/reviews/projects/${projectId}/error-stats`);
    return safeList(extractData(response));
  } catch (error) {
    if (error?.response?.status === 404) {
      const fallbackResponse = await client.get(`/error-types/projects/${projectId}/stats`);
      return safeList(extractData(fallbackResponse));
    }
    throw error;
  }
};

const safeRequest = async (requestFn, fallbackValue) => {
  try {
    const data = await requestFn();
    return { data, error: null };
  } catch (error) {
    return { data: fallbackValue, error };
  }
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

function DonutCard({ title, subtitle, data, colors }) {
  const hasData = data.some((item) => toNumber(item.value) > 0);

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      {!hasData ? (
        <div className="mt-8 rounded-lg border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
          No data available
        </div>
      ) : (
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={95}
                paddingAngle={3}
              >
                {data.map((entry, index) => (
                  <Cell key={`${entry.name}-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${toNumber(value).toLocaleString()}`, name]}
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
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {data.map((item, index) => (
          <div key={item.name} className="flex items-center gap-2 text-xs text-slate-600">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <span>
              {item.name}: {toNumber(item.value).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ManagerDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dashboardData, setDashboardData] = useState({
    projects: [],
    projectRows: [],
    warnings: [],
    queueItems: [],
    queueUnavailableReason: "",
    metrics: {
      totalProjects: 0,
      activeProjects: 0,
      draftProjects: 0,
      archivedProjects: 0,
      totalDatasets: 0,
      attachedDatasets: 0,
      availableDatasets: 0,
      annotatorCount: 0,
      reviewerCount: 0,
      totalTasks: 0,
      totalDataItems: 0,
      totalAnnotatedItems: 0,
      taskProgressRate: 0,
      totalAnnotations: 0,
      pendingReview: 0,
      approved: 0,
      rejected: 0,
      needFix: 0,
      reviewCompletionRate: 0,
    },
    taskStatusChart: [],
    reviewStatusChart: [],
    topErrors: [],
  });

  const loadDashboard = useCallback(async (silent = false) => {
    const client = apiClient();
    const warnings = [];

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    try {
      const projectsResponse = await client.get("/projects");
      const projects = safeList(extractData(projectsResponse));

      const [datasetsResult, usersResult] = await Promise.all([
        safeRequest(async () => safeList(extractData(await client.get("/datasets"))), []),
        safeRequest(async () => safeList(extractData(await client.get("/manager/users"))), []),
      ]);

      if (datasetsResult.error) {
        warnings.push(`Dataset data unavailable: ${getErrorMessage(datasetsResult.error, "Unknown error")}`);
      }
      if (usersResult.error) {
        warnings.push(`User data unavailable: ${getErrorMessage(usersResult.error, "Unknown error")}`);
      }

      const datasets = datasetsResult.data;
      const users = usersResult.data;

      const projectBundles = await Promise.all(
        projects.map(async (project) => {
          const [tasksResult, reviewStatsResult, errorStatsResult] = await Promise.all([
            safeRequest(() => fetchAllTasksByProject(client, project.id), []),
            safeRequest(
              async () =>
                extractData(await client.get(`/reviews/projects/${project.id}/stats`)) ||
                EMPTY_REVIEW_STATS,
              EMPTY_REVIEW_STATS,
            ),
            safeRequest(() => fetchProjectErrorStats(client, project.id), []),
          ]);

          if (tasksResult.error) {
            warnings.push(
              `Tasks unavailable for "${project.name}": ${getErrorMessage(
                tasksResult.error,
                "Unknown error",
              )}`,
            );
          }
          if (reviewStatsResult.error) {
            warnings.push(
              `Review stats unavailable for "${project.name}": ${getErrorMessage(
                reviewStatsResult.error,
                "Unknown error",
              )}`,
            );
          }
          if (errorStatsResult.error) {
            warnings.push(
              `Error stats unavailable for "${project.name}": ${getErrorMessage(
                errorStatsResult.error,
                "Unknown error",
              )}`,
            );
          }

          return {
            project,
            tasks: safeList(tasksResult.data),
            reviewStats: reviewStatsResult.data || EMPTY_REVIEW_STATS,
            errorStats: safeList(errorStatsResult.data),
          };
        }),
      );

      const queueResult = await safeRequest(async () => {
        const response = await client.get("/reviews/pending/all", {
          params: {
            page: 0,
            size: 8,
            sortBy: "annotatedAt",
            sortDir: "DESC",
          },
        });
        const payload = extractData(response) || {};
        return safeList(payload.content);
      }, []);

      const queueItems = queueResult.data;
      const queueUnavailableReason = queueResult.error
        ? getErrorMessage(queueResult.error, "Unable to load pending queue")
        : "";

      const totalProjects = projects.length;
      const activeProjects = projects.filter((item) => item.status === "ACTIVE").length;
      const draftProjects = projects.filter((item) => item.status === "DRAFT").length;
      const archivedProjects = projects.filter((item) => item.status === "ARCHIVED").length;
      const totalDatasets = datasets.length;
      const attachedDatasets = datasets.filter((item) => safeList(item.projectIds).length > 0).length;
      const availableDatasets = totalDatasets - attachedDatasets;
      const annotatorCount = users.filter((item) => item.roleName === "ANNOTATOR").length;
      const reviewerCount = users.filter((item) => item.roleName === "REVIEWER").length;

      const taskStatusCounts = TASK_STATUSES.reduce((result, status) => {
        result[status] = 0;
        return result;
      }, {});
      const reviewTotals = { ...EMPTY_REVIEW_STATS };
      const errorMap = new Map();

      let totalTasks = 0;
      let totalDataItems = 0;
      let totalAnnotatedItems = 0;

      const projectRows = projectBundles.map(({ project, tasks, reviewStats, errorStats }) => {
        const taskCount = tasks.length;
        const projectTotalDataItems = tasks.reduce(
          (sum, task) => sum + toNumber(task.totalDataItems),
          0,
        );
        const projectAnnotatedItems = tasks.reduce(
          (sum, task) => sum + toNumber(task.annotatedItems),
          0,
        );
        const taskProgressRate =
          projectTotalDataItems > 0
            ? (projectAnnotatedItems / projectTotalDataItems) * 100
            : taskCount > 0
              ? tasks.reduce((sum, task) => sum + toNumber(task.progress), 0) / taskCount
              : 0;

        totalTasks += taskCount;
        totalDataItems += projectTotalDataItems;
        totalAnnotatedItems += projectAnnotatedItems;

        tasks.forEach((task) => {
          const status = task?.status;
          if (status && Object.prototype.hasOwnProperty.call(taskStatusCounts, status)) {
            taskStatusCounts[status] += 1;
          }
        });

        reviewTotals.totalAnnotations += toNumber(reviewStats.totalAnnotations);
        reviewTotals.pendingReview += toNumber(reviewStats.pendingReview);
        reviewTotals.approved += toNumber(reviewStats.approved);
        reviewTotals.rejected += toNumber(reviewStats.rejected);
        reviewTotals.needFix += toNumber(reviewStats.needFix);

        safeList(errorStats).forEach((entry) => {
          const key = entry.errorTypeId ?? entry.errorTypeName ?? "unknown";
          const current = errorMap.get(key) || {
            errorTypeId: entry.errorTypeId,
            errorTypeName: entry.errorTypeName || "Unknown",
            severity: entry.severity || "N/A",
            count: 0,
          };
          current.count += toNumber(entry.count);
          errorMap.set(key, current);
        });

        const topProjectError = [...safeList(errorStats)].sort(
          (a, b) => toNumber(b.count) - toNumber(a.count),
        )[0];

        return {
          projectId: project.id,
          projectName: project.name || `Project #${project.id}`,
          status: project.status || "UNKNOWN",
          startDate: project.startDate,
          endDate: project.endDate,
          taskCount,
          totalDataItems: projectTotalDataItems,
          annotatedItems: projectAnnotatedItems,
          taskProgressRate,
          reviewStats: {
            totalAnnotations: toNumber(reviewStats.totalAnnotations),
            pendingReview: toNumber(reviewStats.pendingReview),
            approved: toNumber(reviewStats.approved),
            rejected: toNumber(reviewStats.rejected),
            needFix: toNumber(reviewStats.needFix),
            reviewCompletionRate: toNumber(reviewStats.reviewCompletionRate),
          },
          topError:
            topProjectError && toNumber(topProjectError.count) > 0
              ? `${topProjectError.errorTypeName} (${toNumber(topProjectError.count)})`
              : "-",
        };
      });

      const taskProgressRate =
        totalDataItems > 0
          ? (totalAnnotatedItems / totalDataItems) * 100
          : totalTasks > 0
            ? projectRows.reduce((sum, row) => sum + toNumber(row.taskProgressRate), 0) /
              totalProjects
            : 0;

      const reviewCompletionRate =
        reviewTotals.totalAnnotations > 0
          ? ((reviewTotals.approved + reviewTotals.rejected) / reviewTotals.totalAnnotations) * 100
          : 0;

      const taskStatusChart = TASK_STATUSES.map((status) => ({
        name: TASK_STATUS_LABELS[status],
        value: taskStatusCounts[status],
      }));

      const reviewStatusChart = [
        { name: "Approved", value: reviewTotals.approved },
        { name: "Rejected", value: reviewTotals.rejected },
        { name: "Need fix", value: reviewTotals.needFix },
        { name: "Pending review", value: reviewTotals.pendingReview },
      ];

      const allErrors = [...errorMap.values()].sort((a, b) => b.count - a.count);
      const totalErrorCount = allErrors.reduce((sum, entry) => sum + entry.count, 0);
      const topErrors = allErrors.slice(0, 8).map((entry) => ({
        ...entry,
        percentage: totalErrorCount > 0 ? (entry.count / totalErrorCount) * 100 : 0,
      }));

      setDashboardData({
        projects,
        projectRows,
        warnings,
        queueItems,
        queueUnavailableReason,
        metrics: {
          totalProjects,
          activeProjects,
          draftProjects,
          archivedProjects,
          totalDatasets,
          attachedDatasets,
          availableDatasets,
          annotatorCount,
          reviewerCount,
          totalTasks,
          totalDataItems,
          totalAnnotatedItems,
          taskProgressRate,
          totalAnnotations: reviewTotals.totalAnnotations,
          pendingReview: reviewTotals.pendingReview,
          approved: reviewTotals.approved,
          rejected: reviewTotals.rejected,
          needFix: reviewTotals.needFix,
          reviewCompletionRate,
        },
        taskStatusChart,
        reviewStatusChart,
        topErrors,
      });
    } catch (loadError) {
      setError(getErrorMessage(loadError, "Unable to load manager dashboard."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  useRealtimeRefresh({
    topics: [
      "/topic/projects/updates",
      "/topic/annotator-tasks/refresh",
      "/topic/review-tasks/refresh",
    ],
    debounceMs: 900,
    onRefresh: () => {
      loadDashboard(true);
    },
  });

  const summaryCards = useMemo(
    () => [
      {
        title: "Total projects",
        value: dashboardData.metrics.totalProjects.toLocaleString(),
        subtitle: `${dashboardData.metrics.activeProjects} active`,
      },
      {
        title: "Datasets",
        value: dashboardData.metrics.totalDatasets.toLocaleString(),
        subtitle: `${dashboardData.metrics.attachedDatasets} attached / ${dashboardData.metrics.availableDatasets} available`,
      },
      {
        title: "Members",
        value: (
          dashboardData.metrics.annotatorCount + dashboardData.metrics.reviewerCount
        ).toLocaleString(),
        subtitle: `${dashboardData.metrics.annotatorCount} annotators, ${dashboardData.metrics.reviewerCount} reviewers`,
      },
      {
        title: "Annotation tasks",
        value: dashboardData.metrics.totalTasks.toLocaleString(),
        subtitle: `${dashboardData.metrics.totalAnnotatedItems.toLocaleString()} / ${dashboardData.metrics.totalDataItems.toLocaleString()} items`,
      },
      {
        title: "Task progress",
        value: formatPercent(dashboardData.metrics.taskProgressRate),
        subtitle: "Based on annotated items",
      },
      {
        title: "Review completion",
        value: formatPercent(dashboardData.metrics.reviewCompletionRate),
        subtitle: `${dashboardData.metrics.approved.toLocaleString()} approved, ${dashboardData.metrics.rejected.toLocaleString()} rejected`,
      },
    ],
    [dashboardData.metrics],
  );

  if (loading) {
    return <ManagerDashboardLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Dashboard</p>
          <h1 className="text-3xl font-semibold text-slate-900">Manager Overview</h1>
          <p className="text-sm text-slate-600">
            Real-time summary for project progress, review quality, and team workload.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {!!dashboardData.warnings.length && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-semibold">Some sections are partially unavailable:</p>
          <ul className="mt-2 list-disc pl-5">
            {dashboardData.warnings.slice(0, 4).map((warning, index) => (
              <li key={`${warning}-${index}`}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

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
        <DonutCard
          title="Task status distribution"
          subtitle="All tasks from your accessible projects."
          data={dashboardData.taskStatusChart}
          colors={["#3b82f6", "#0ea5e9", "#f59e0b", "#22c55e", "#ef4444", "#94a3b8"]}
        />
        <DonutCard
          title="Review decisions"
          subtitle="Latest review state by annotation."
          data={dashboardData.reviewStatusChart}
          colors={["#16a34a", "#dc2626", "#f97316", "#6366f1"]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Quality Snapshot</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <MetricCard
              title="Total annotations"
              value={dashboardData.metrics.totalAnnotations.toLocaleString()}
            />
            <MetricCard
              title="Pending review"
              value={dashboardData.metrics.pendingReview.toLocaleString()}
            />
            <MetricCard
              title="Approved"
              value={dashboardData.metrics.approved.toLocaleString()}
            />
            <MetricCard
              title="Need fix"
              value={dashboardData.metrics.needFix.toLocaleString()}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Top Error Types</h2>
          {!dashboardData.topErrors.length ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No error data available
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {dashboardData.topErrors.map((entry, index) => (
                <div key={`${entry.errorTypeName}-${index}`}>
                  <div className="flex items-center justify-between text-sm">
                    <p className="font-medium text-slate-800">{entry.errorTypeName}</p>
                    <p className="text-slate-600">
                      {entry.count.toLocaleString()} ({formatPercent(entry.percentage)})
                    </p>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-rose-500"
                      style={{ width: `${Math.min(100, entry.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Project Health</h2>
          <p className="text-xs text-slate-500">{dashboardData.projectRows.length} project(s)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Project</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Tasks</th>
                <th className="px-4 py-3 text-left">Progress</th>
                <th className="px-4 py-3 text-left">Review</th>
                <th className="px-4 py-3 text-left">Top error</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!dashboardData.projectRows.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No projects found.
                  </td>
                </tr>
              )}
              {dashboardData.projectRows.map((row) => (
                <tr key={row.projectId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{row.projectName}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(row.startDate)} - {formatDateTime(row.endDate)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        PROJECT_STATUS_STYLES[row.status] || "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{row.taskCount.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{formatPercent(row.taskProgressRate)}</p>
                    <p className="text-xs text-slate-500">
                      {row.annotatedItems.toLocaleString()} / {row.totalDataItems.toLocaleString()} items
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>Approved: {row.reviewStats.approved.toLocaleString()}</p>
                    <p>Rejected: {row.reviewStats.rejected.toLocaleString()}</p>
                    <p>Pending: {row.reviewStats.pendingReview.toLocaleString()}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{row.topError}</td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/manager/projects/${row.projectId}`}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                    >
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Pending Review Queue</h2>
        {dashboardData.queueUnavailableReason ? (
          <p className="mt-3 text-sm text-slate-600">
            Queue is unavailable: {dashboardData.queueUnavailableReason}
          </p>
        ) : !dashboardData.queueItems.length ? (
          <p className="mt-3 text-sm text-slate-500">No pending annotations.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-left">Project</th>
                  <th className="px-4 py-3 text-left">Annotator</th>
                  <th className="px-4 py-3 text-left">File</th>
                  <th className="px-4 py-3 text-left">Submitted at</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dashboardData.queueItems.map((item) => (
                  <tr key={item.annotationId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{item.projectName}</td>
                    <td className="px-4 py-3 text-slate-700">{item.annotatorName}</td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-slate-700">
                      {item.dataItemFileName || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(item.annotatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerDashboardPage;
