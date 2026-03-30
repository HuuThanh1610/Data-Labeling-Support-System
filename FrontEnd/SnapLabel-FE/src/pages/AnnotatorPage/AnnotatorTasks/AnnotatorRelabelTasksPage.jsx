import React, { useMemo, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchTasksRequest } from "../../../feature/annotator/annotatorSlice";
import useRealtimeRefresh from "../../../hooks/useRealtimeRefresh";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

const RELABEL_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "rework_required", label: "Needs Relabel" },
];

const ANNOTATOR_TASK_REFRESH_TOPIC = "/topic/annotator-tasks/refresh";
const HIGHLIGHT_DURATION_MS = 5000;

const normalizeApiStatus = (apiStatus) =>
  String(apiStatus || "").trim().toUpperCase();

const mapStatus = (apiStatus) => {
  const normalized = normalizeApiStatus(apiStatus);
  if (normalized === "REWORK_REQUIRED") return "rework_required";
  if (normalized === "RELABEL_SUBMITTED") return "submitted";
  if (normalized === "IN_PROGRESS") return "in_progress";
  if (normalized === "ASSIGNED") return "assigned";
  return "assigned";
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

const resolveDueTimestamp = (task) => {
  const timestamp = new Date(task?.dueDateTime || "").getTime();
  return Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY;
};

const compareRelabelOrder = (left, right) => {
  const leftDue = resolveDueTimestamp(left);
  const rightDue = resolveDueTimestamp(right);
  if (leftDue !== rightDue) {
    return leftDue - rightDue;
  }

  return String(left?.projectName || "").localeCompare(
    String(right?.projectName || ""),
  );
};

const AnnotatorRelabelTasksPage = () => {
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
  const [openingTaskId, setOpeningTaskId] = useState(null);
  const [highlightTaskId, setHighlightTaskId] = useState(null);

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchTasksRequest({ scope: "relabel" }));
    }
  }, [dispatch, user?.id]);

  useRealtimeRefresh({
    enabled: Boolean(user?.id),
    topics: [ANNOTATOR_TASK_REFRESH_TOPIC],
    debounceMs: 700,
    onRefresh: ({ payload }) => {
      if (payload && payload.reloadAnnotatorTasks === false) return;
      dispatch(fetchTasksRequest({ scope: "relabel" }));
    },
  });

  const tasks = useMemo(
    () =>
      (annotatorTasks || [])
        .map(mapTask)
        .filter((task) => task.status === "rework_required")
        .filter((task) => !task.isOverdue)
        .sort(compareRelabelOrder),
    [annotatorTasks],
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (filters.status !== "all" && task.status !== filters.status)
          return false;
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
    if (normalizeApiStatus(task.rawStatus) !== "REWORK_REQUIRED") return;

    setOpeningTaskId(task.id);
    navigate(`/annotator/annotation/${task.id}`, {
      state: {
        readOnly: false,
        projectId: task.projectId,
        datasetId: task.datasetId,
        taskStatus: task.rawStatus,
        backTarget: "relabel",
        shouldMarkInProgress: false,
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
      <TasksHeader tasks={tasks} title="Re-label Tasks" variant="relabel" />
      <TasksFilter
        filters={filters}
        onFilterChange={(filterType, value) =>
          setFilters((prev) => ({ ...prev, [filterType]: value }))
        }
        statusOptions={RELABEL_STATUS_OPTIONS}
      />

      <div className="space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onStart={handleStartTask}
            onViewGuideline={handleViewGuideline}
            isLoading={openingTaskId === task.id}
            isHighlighted={String(task.id) === highlightTaskId}
            cardId={`annotator-task-card-${task.id}`}
          />
        ))}

        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
            <div className="text-6xl mb-4">R</div>
            <h3 className="text-lg font-medium text-slate-800 mb-2">
              No relabel tasks found
            </h3>
            <p className="text-slate-600">
              Rejected tasks requiring relabel will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnotatorRelabelTasksPage;
