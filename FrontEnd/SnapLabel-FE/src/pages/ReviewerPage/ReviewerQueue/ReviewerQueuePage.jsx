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

const mapAnnotationType = (labelSchemaName = "") => {
  const schema = labelSchemaName.toLowerCase();
  if (schema.includes("bounding") || schema.includes("bbox")) {
    return "bounding_box";
  }
  return "classification";
};

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return dateString.split("T")[0];
};

const mapTaskToQueueTask = (task) => ({
  id: task.id,
  projectId: task.projectId,
  datasetId: task.datasetId,
  labelSchemaId: task.labelSchemaId,
  labelSchemaName: task.labelSchemaName || "",
  projectName: task.projectName || `Task #${task.id}`,
  datasetName: task.datasetName || "N/A",
  annotatorName: "N/A",
  submittedAt: formatDate(task.dueDate),
  itemsCount: task.totalDataItems ?? 0,
  annotationType: mapAnnotationType(task.labelSchemaName),
  status: normalizeReviewStatus(task.status),
  rawStatus: String(task.status || "").toUpperCase(),
  approvedCount: task.annotatedItems ?? 0,
  rejectedCount: 0,
});

function ReviewerQueuePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { reviewerTasks, reviewerTasksLoading, reviewerTasksError } =
    useSelector((state) => state.reviewer);

  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchReviewerTasksRequest({ reviewerId: user.id }));
    }
  }, [dispatch, user?.id]);

  const tasks = useMemo(
    () => (reviewerTasks || []).map(mapTaskToQueueTask),
    [reviewerTasks],
  );
  const headerStats = useMemo(
    () => ({
      total: tasks.length,
      submitted: tasks.filter((task) => task.status === "submitted").length,
      approved: tasks.filter((task) => task.status === "approved").length,
      rejected: tasks.filter((task) => task.status === "rejected").length,
    }),
    [tasks],
  );

  const filtered = tasks.filter((task) => {
    const matchStatus = filterStatus === "all" || task.status === filterStatus;
    const query = search.toLowerCase();
    const matchSearch =
      task.projectName.toLowerCase().includes(query) ||
      task.datasetName.toLowerCase().includes(query) ||
      task.annotatorName.toLowerCase().includes(query);
    return matchStatus && matchSearch;
  });

  if (reviewerTasksLoading)
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500" />
      </div>
    );

  if (reviewerTasksError)
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{reviewerTasksError}</p>
      </div>
    );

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
            <p className="text-slate-500">No tasks found.</p>
          </div>
        )}
        {filtered.map((task) => (
          <QueueTaskCard key={task.id} task={task} />
        ))}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
