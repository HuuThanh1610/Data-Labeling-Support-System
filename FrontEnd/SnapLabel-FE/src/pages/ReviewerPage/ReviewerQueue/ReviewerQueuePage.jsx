import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReviewerTasksRequest } from "../../../feature/reviewer/reviewerSlice";
import QueueHeader from "./components/QueueHeader";
import QueueSearch from "./components/QueueSearch";
import QueueTaskCard from "./components/QueueTaskCard";

const normalizeReviewStatus = (apiStatus) => {
  const status = String(apiStatus || "").toUpperCase();
  if (status === "APPROVED") return "approved";
  if (status === "REJECTED") return "rejected";
  return "submitted";
};

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return dateString.split("T")[0];
};

const formatNames = (values = []) => {
  const unique = Array.from(new Set(values.filter(Boolean)));
  if (unique.length === 0) return "N/A";
  if (unique.length <= 2) return unique.join(", ");
  return `${unique.slice(0, 2).join(", ")} +${unique.length - 2}`;
};

const mapAnnotation = (annotation) => ({
  id: annotation.id,
  taskId: annotation.taskId ?? annotation.task?.id ?? null,
  projectId:
    annotation.projectId ??
    annotation.project?.id ??
    annotation.task?.projectId ??
    annotation.task?.project?.id ??
    null,
  projectName:
    annotation.projectName ||
    annotation.project?.name ||
    annotation.task?.projectName ||
    annotation.task?.project?.name ||
    "N/A",
  datasetName:
    annotation.datasetName ||
    annotation.dataset?.name ||
    annotation.task?.datasetName ||
    annotation.task?.dataset?.name ||
    "N/A",
  annotatorName: annotation.annotatorName || annotation.annotator?.fullName || "N/A",
  dataItemId: annotation.dataItemId ?? annotation.dataItem?.id ?? null,
  dataItemFileName:
    annotation.dataItemFileName || annotation.dataItem?.fileName || "N/A",
  dataItemFileUrl: annotation.dataItemFileUrl || annotation.dataItem?.fileUrl || "",
  resultData: annotation.resultData || {},
  reviewStatus:
    annotation.reviewStatus ??
    annotation.status ??
    annotation.review?.status ??
    "NOT_REVIEWED",
  reviewComment:
    annotation.reviewComment ??
    annotation.review?.comment ??
    "",
  createdAt: annotation.createdAt || null,
  status: normalizeReviewStatus(
    annotation.reviewStatus ?? annotation.status ?? annotation.review?.status,
  ),
});

const mapProjectGroup = (projectId, items, groupKey) => {
  const first = items[0] || {};
  const needReviewCount = items.filter((item) => item.status === "submitted").length;
  const approvedCount = items.filter((item) => item.status === "approved").length;
  const rejectedCount = items.filter((item) => item.status === "rejected").length;

  const latest = [...items]
    .filter((item) => item.createdAt)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  const projectStatus =
    needReviewCount > 0 ? "submitted" : rejectedCount > 0 ? "rejected" : "approved";

  return {
    id: groupKey || `project-${projectId || "unknown"}`,
    projectId,
    fallbackTaskId: first.taskId || null,
    annotationItems: items,
    projectName: first.projectName || "N/A",
    datasetNamesText: formatNames(items.map((item) => item.datasetName)),
    annotatorNamesText: formatNames(items.map((item) => item.annotatorName)),
    totalCount: items.length,
    needReviewCount,
    approvedCount,
    rejectedCount,
    status: projectStatus,
    submittedAt: formatDate(latest?.createdAt),
    latestTimestamp: latest?.createdAt ? new Date(latest.createdAt).getTime() : 0,
  };
};

function ReviewerQueuePage() {
  const dispatch = useDispatch();
  const { reviewerTasks, reviewerTasksLoading, reviewerTasksError } =
    useSelector((state) => state.reviewer);

  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchReviewerTasksRequest());
  }, [dispatch]);

  const annotations = useMemo(
    () => (reviewerTasks || []).map(mapAnnotation),
    [reviewerTasks],
  );

  const groupedProjects = useMemo(() => {
    const byProject = new Map();
    annotations.forEach((item) => {
      const key =
        item.projectId !== null && item.projectId !== undefined
          ? `project:${item.projectId}`
          : item.taskId !== null && item.taskId !== undefined
            ? `task:${item.taskId}`
            : "unknown";
      if (!byProject.has(key)) byProject.set(key, []);
      byProject.get(key).push(item);
    });

    return Array.from(byProject.entries())
      .map(([key, items]) => {
        const [kind, rawId] = String(key).split(":");
        const parsedId = Number(rawId);
        const projectId =
          kind === "project" && Number.isFinite(parsedId) ? parsedId : null;
        return mapProjectGroup(projectId, items, key);
      })
      .sort((a, b) => {
        if (b.needReviewCount !== a.needReviewCount) {
          return b.needReviewCount - a.needReviewCount;
        }
        return b.latestTimestamp - a.latestTimestamp;
      });
  }, [annotations]);

  const headerStats = useMemo(
    () => ({
      total: annotations.length,
      submitted: annotations.filter((item) => item.status === "submitted").length,
      approved: annotations.filter((item) => item.status === "approved").length,
      rejected: annotations.filter((item) => item.status === "rejected").length,
    }),
    [annotations],
  );

  const filtered = useMemo(() => {
    const query = search.toLowerCase();
    return groupedProjects.filter((project) => {
      const matchStatus =
        filterStatus === "all" || String(project.status) === String(filterStatus);
      const matchSearch =
        project.projectName.toLowerCase().includes(query) ||
        project.datasetNamesText.toLowerCase().includes(query) ||
        project.annotatorNamesText.toLowerCase().includes(query);
      return matchStatus && matchSearch;
    });
  }, [filterStatus, groupedProjects, search]);

  if (reviewerTasksLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500" />
      </div>
    );
  }

  if (reviewerTasksError) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{reviewerTasksError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <QueueHeader stats={headerStats} />
      <QueueSearch
        search={search}
        onSearch={setSearch}
        statusFilter={filterStatus}
        onStatusFilterChange={setFilterStatus}
      />

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-100">
            <div className="text-5xl mb-3">No Results</div>
            <p className="text-slate-500">No projects found.</p>
          </div>
        )}
        {filtered.map((project) => (
          <QueueTaskCard key={project.id} task={project} />
        ))}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
