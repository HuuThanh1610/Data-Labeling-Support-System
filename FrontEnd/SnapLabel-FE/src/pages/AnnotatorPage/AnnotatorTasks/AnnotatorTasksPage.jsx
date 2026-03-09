import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasksRequest } from "../../../feature/annotator/annotatorSlice";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

const MY_TASK_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "submitted", label: "Submitted" },
  { value: "rejected", label: "Rejected" },
];

const normalizeApiStatus = (apiStatus) =>
  String(apiStatus || "").trim().toUpperCase();

const mapStatus = (apiStatus) => {
  switch (normalizeApiStatus(apiStatus)) {
    case "ASSIGNED":
      return "assigned";
    case "IN_PROGRESS":
      return "in_progress";
    case "SUBMITTED":
      return "submitted";
    case "APPROVED":
      return "approved";
    case "REJECTED":
      return "rejected";
    default:
      return "assigned";
  }
};

const toDateOnly = (value) => {
  if (!value) return null;

  const raw = String(value).split("T")[0];
  const [year, month, day] = raw.split("-").map(Number);

  if (year && month && day) {
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const isTaskExpired = (dueDateTime) => {
  const dueDate = toDateOnly(dueDateTime);
  if (!dueDate) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return today.getTime() > dueDate.getTime();
};

const mapTask = (task) => ({
  id: task.id,
  projectId: task.projectId,
  projectName: task.projectName,
  description: task.datasetName || "",
  rawStatus: task.status,
  status: mapStatus(task.status),
  dueDate: task.dueDate ? task.dueDate.split("T")[0] : null,
  dueDateTime: task.dueDate || null,
  assignedDate: null,
  datasetId: task.datasetId,
  labelSchemaId: task.labelSchemaId,
  labelSchemaName: task.labelSchemaName,
  labelSchemas: task.labelSchemaId
    ? [{ id: task.labelSchemaId, name: task.labelSchemaName }]
    : [],
  completedItems: task.annotatedItems ?? 0,
  itemsCount: task.totalDataItems ?? 0,
  progress: task.progress ?? 0,
});

const TasksPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    tasks: annotatorTasks,
    tasksLoading,
    tasksError,
  } = useSelector((state) => state.annotator);

  const [filters, setFilters] = useState({ status: "all", search: "" });
  const [startingTaskId, setStartingTaskId] = useState(null);

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchTasksRequest({ annotatorId: user.id }));
    }
  }, [dispatch, user?.id]);

  useEffect(() => {
    const saved = sessionStorage.getItem("tasks_scroll");
    if (saved) {
      sessionStorage.removeItem("tasks_scroll");
      requestAnimationFrame(() => window.scrollTo(0, parseInt(saved, 10)));
    }
  }, []);

  const tasks = (annotatorTasks || [])
    .map(mapTask)
    .filter(
      (task) =>
        normalizeApiStatus(task.rawStatus) !== "APPROVED" &&
        !isTaskExpired(task.dueDateTime),
    );

  const filteredTasks = tasks.filter((task) => {
    if (filters.status !== "all" && task.status !== filters.status) return false;
    if (!filters.search) return true;
    const query = filters.search.toLowerCase();
    return (
      task.projectName.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query)
    );
  });

  const handleStartTask = (task) => {
    const normalizedStatus = normalizeApiStatus(task.rawStatus);
    const canOpen =
      normalizedStatus === "ASSIGNED" ||
      normalizedStatus === "IN_PROGRESS" ||
      normalizedStatus === "REJECTED";

    if (!canOpen) {
      if (normalizedStatus === "SUBMITTED") {
        alert("Task has been submitted and is waiting for review.");
      }
      return;
    }

    setStartingTaskId(task.id);
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: false,
        projectId: task.projectId,
        datasetId: task.datasetId,
        taskStatus: task.rawStatus,
        backTarget: "tasks",
        shouldMarkInProgress:
          normalizedStatus === "ASSIGNED" || normalizedStatus === "REJECTED",
      },
    });
    setStartingTaskId(null);
  };

  const handleViewSubmittedDetail = (task) => {
    const normalizedStatus = normalizeApiStatus(task.rawStatus);
    if (normalizedStatus !== "SUBMITTED") return;

    setStartingTaskId(task.id);
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: true,
        projectId: task.projectId,
        datasetId: task.datasetId,
        backTarget: "tasks",
      },
    });
    setStartingTaskId(null);
  };

  const handleViewGuideline = (task) => {
    if (!task.projectId) return;
    navigate(`/annotator/guidelines/${task.projectId}`, {
      state: {
        projectName: task.projectName,
      },
    });
  };

  if (tasksLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (tasksError) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{tasksError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <TasksHeader tasks={tasks} title="My Tasks" variant="active" />
      <TasksFilter
        filters={filters}
        onFilterChange={(filterType, value) =>
          setFilters((prev) => ({ ...prev, [filterType]: value }))
        }
        statusOptions={MY_TASK_STATUS_OPTIONS}
      />

      <div className="space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onStart={handleStartTask}
            onDetail={handleViewSubmittedDetail}
            onViewGuideline={handleViewGuideline}
            isLoading={startingTaskId === task.id}
          />
        ))}

        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
            <div className="text-6xl mb-4">T</div>
            <h3 className="text-lg font-medium text-slate-800 mb-2">
              No tasks found
            </h3>
            <p className="text-slate-600">
              Try adjusting your filters to see more tasks.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TasksPage;
