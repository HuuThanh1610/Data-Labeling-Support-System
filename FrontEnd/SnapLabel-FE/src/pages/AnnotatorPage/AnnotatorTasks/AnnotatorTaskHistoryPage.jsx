import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasksRequest } from "../../../feature/annotator/annotatorSlice";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

const HISTORY_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "approved", label: "Approved" },
  { value: "expired", label: "Expired" },
];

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

const mapTask = (task) => {
  const expired = isTaskExpired(task.dueDate);
  const isApproved = (task.status || "").toUpperCase() === "APPROVED";

  return {
    id: task.id,
    projectId: task.projectId,
    projectName: task.projectName,
    description: task.datasetName || "",
    rawStatus: task.status,
    status: isApproved ? "approved" : "expired",
    dueDate: task.dueDate ? task.dueDate.split("T")[0] : null,
    dueDateTime: task.dueDate || null,
    isExpired: expired,
    datasetId: task.datasetId,
    progress: task.progress ?? 0,
  };
};

const AnnotatorTaskHistoryPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    tasks: annotatorTasks,
    tasksLoading,
    tasksError,
  } = useSelector((state) => state.annotator);

  const [filters, setFilters] = useState({ status: "all", search: "" });
  const [openingTaskId, setOpeningTaskId] = useState(null);

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchTasksRequest({ annotatorId: user.id }));
    }
  }, [dispatch, user?.id]);

  const tasks = (annotatorTasks || [])
    .filter((task) => (task.status || "").toUpperCase() === "APPROVED" || isTaskExpired(task.dueDate))
    .map(mapTask);

  const filteredTasks = tasks.filter((task) => {
    if (filters.status !== "all" && task.status !== filters.status) return false;
    if (!filters.search) return true;
    const query = filters.search.toLowerCase();
    return (
      task.projectName.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query)
    );
  });

  const handleReviewTask = (task) => {
    setOpeningTaskId(task.id);
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: true,
        projectId: task.projectId,
        datasetId: task.datasetId,
        backTarget: "history",
      },
    });
    setOpeningTaskId(null);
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
      <TasksHeader tasks={tasks} title="Task History" variant="history" />
      <TasksFilter
        filters={filters}
        onFilterChange={(filterType, value) =>
          setFilters((prev) => ({ ...prev, [filterType]: value }))
        }
        statusOptions={HISTORY_STATUS_OPTIONS}
      />

      <div className="space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            mode="history"
            onStart={handleReviewTask}
            onViewGuideline={handleViewGuideline}
            isLoading={openingTaskId === task.id}
          />
        ))}

        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
            <div className="text-6xl mb-4">H</div>
            <h3 className="text-lg font-medium text-slate-800 mb-2">
              No history tasks found
            </h3>
            <p className="text-slate-600">
              Approved tasks or expired tasks will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnotatorTaskHistoryPage;
