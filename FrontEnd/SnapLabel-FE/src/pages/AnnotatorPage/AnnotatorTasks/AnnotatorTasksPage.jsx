import React, { useMemo, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchTasksRequest,
} from "../../../feature/annotator/annotatorSlice";
import useRealtimeRefresh from "../../../hooks/useRealtimeRefresh";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

const MY_TASK_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
];

const ANNOTATOR_TASK_REFRESH_TOPIC = "/topic/annotator-tasks/refresh";
const HIGHLIGHT_DURATION_MS = 5000;

const normalizeApiStatus = (apiStatus) =>
  String(apiStatus || "").trim().toUpperCase();

const mapStatus = (apiStatus) => {
  switch (normalizeApiStatus(apiStatus)) {
    case "ASSIGNED":
      return "assigned";
    case "REWORK_REQUIRED":
      return "rework_required";
    case "IN_PROGRESS":
      return "in_progress";
    case "RELABEL_SUBMITTED":
    case "SUBMITTED":
      return "submitted";
    default:
      return "assigned";
  }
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
  completedItems: task.completedItems ?? 0,
  itemsCount: task.totalItems ?? 0,
  progress: task.progress ?? 0,
  isOverdue: Boolean(task.isOverdue),
});

const ACTIVE_STATUS_PRIORITY = {
  in_progress: 0,
  assigned: 1,
};

const resolveDueTimestamp = (task) => {
  const timestamp = new Date(task?.dueDateTime || "").getTime();
  return Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY;
};

const compareActiveTaskOrder = (left, right) => {
  const leftPriority = ACTIVE_STATUS_PRIORITY[left?.status] ?? 99;
  const rightPriority = ACTIVE_STATUS_PRIORITY[right?.status] ?? 99;
  if (leftPriority !== rightPriority) {
    return leftPriority - rightPriority;
  }

  const leftDue = resolveDueTimestamp(left);
  const rightDue = resolveDueTimestamp(right);
  if (leftDue !== rightDue) {
    return leftDue - rightDue;
  }

  return String(left?.projectName || "").localeCompare(
    String(right?.projectName || ""),
  );
};

const TasksPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    tasks: annotatorTasks,
    tasksLoading,
    tasksError,
  } = useSelector((state) => state.annotator);

  const [filters, setFilters] = useState({ status: "all", search: "" });
  const [startingTaskId, setStartingTaskId] = useState(null);
  const [highlightTaskId, setHighlightTaskId] = useState(null);

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchTasksRequest({ scope: "active" }));
    }
  }, [dispatch, user?.id]);

  useRealtimeRefresh({
    enabled: Boolean(user?.id),
    topics: [ANNOTATOR_TASK_REFRESH_TOPIC],
    debounceMs: 700,
    onRefresh: ({ payload }) => {
      if (payload && payload.reloadAnnotatorTasks === false) return;
      dispatch(fetchTasksRequest({ scope: "active" }));
    },
  });

  useEffect(() => {
    const saved = sessionStorage.getItem("tasks_scroll");
    if (saved) {
      sessionStorage.removeItem("tasks_scroll");
      requestAnimationFrame(() => window.scrollTo(0, parseInt(saved, 10)));
    }
  }, []);

  const tasks = useMemo(
    () =>
      (annotatorTasks || [])
        .map(mapTask)
        .filter((task) => task.status !== "rework_required")
        .filter((task) => !task.isOverdue)
        .sort(compareActiveTaskOrder),
    [annotatorTasks],
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (filters.status !== "all" && task.status !== filters.status) return false;
        if (!filters.search) return true;
        const query = filters.search.toLowerCase();
        return (
          task.projectName.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query)
        );
      }),
    [filters.search, filters.status, tasks],
  );

  useEffect(() => {
    const focusAnnotatorTaskId = location.state?.focusAnnotatorTaskId;
    if (!focusAnnotatorTaskId) return;

    const applyFocusTimer = setTimeout(() => {
      setFilters({ status: "all", search: "" });
      setHighlightTaskId(String(focusAnnotatorTaskId));
    }, 0);

    const nextState = { ...(location.state || {}) };
    delete nextState.focusAnnotatorTaskId;
    delete nextState.notificationId;
    navigate(location.pathname, {
      replace: true,
      state: Object.keys(nextState).length > 0 ? nextState : null,
    });

    const timer = setTimeout(() => {
      setHighlightTaskId(null);
    }, HIGHLIGHT_DURATION_MS);

    return () => {
      clearTimeout(applyFocusTimer);
      clearTimeout(timer);
    };
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!highlightTaskId) return;

    const cardElement = document.getElementById(
      `annotator-task-card-${highlightTaskId}`,
    );
    if (!cardElement) return;

    const timer = setTimeout(() => {
      cardElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);

    return () => clearTimeout(timer);
  }, [filteredTasks.length, highlightTaskId, tasksLoading]);

  const handleStartTask = (task) => {
    const normalizedStatus = normalizeApiStatus(task.rawStatus);
    const canOpen =
      normalizedStatus === "ASSIGNED" ||
      normalizedStatus === "IN_PROGRESS" ||
      normalizedStatus === "REWORK_REQUIRED";

    if (!canOpen) return;

    setStartingTaskId(task.id);
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: false,
        projectId: task.projectId,
        datasetId: task.datasetId,
        taskStatus: task.rawStatus,
        backTarget: "tasks",
        shouldMarkInProgress: normalizedStatus === "ASSIGNED",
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
            onViewGuideline={handleViewGuideline}
            isLoading={startingTaskId === task.id}
            isHighlighted={String(task.id) === highlightTaskId}
            cardId={`annotator-task-card-${task.id}`}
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
