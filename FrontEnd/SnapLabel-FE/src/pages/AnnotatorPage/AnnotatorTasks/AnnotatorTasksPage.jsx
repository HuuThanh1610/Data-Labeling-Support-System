import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasksRequest } from "../../../feature/annotator/annotatorSlice";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

const mapStatus = (apiStatus) => {
  switch (apiStatus?.toUpperCase()) {
    case "ASSIGNED":
      return "in_progress";
    case "SUBMITTED":
      return "completed";
    case "APPROVED":
      return "approved";
    case "REJECTED":
      return "rejected";
    case "IN_PROGRESS":
    default:
      return "pending";
  }
};

const mapTask = (task) => ({
  id: task.id,
  projectId: task.projectId,
  projectName: task.projectName,
  description: task.datasetName || "",
  status: mapStatus(task.status),
  dueDate: task.dueDate ? task.dueDate.split("T")[0] : null,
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

  const tasks = (annotatorTasks || []).map(mapTask);

  const filteredTasks = tasks.filter((t) => {
    if (filters.status !== "all" && t.status !== filters.status) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      return (
        t.projectName.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({ ...prev, [filterType]: value }));
  };

  const handleStartTask = (task) => {
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: task.status === "approved",
        projectId: task.projectId,
        datasetId: task.datasetId,
      },
    });
  };

  if (tasksLoading)
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
      </div>
    );

  if (tasksError)
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{tasksError}</p>
      </div>
    );

  return (
    <div className="space-y-6">
      <TasksHeader tasks={tasks} />
      <TasksFilter filters={filters} onFilterChange={handleFilterChange} />
      <div className="space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard key={task.id} task={task} onStart={handleStartTask} />
        ))}
        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
            <div className="text-6xl mb-4">🔍</div>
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
