import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  fetchRejectedAnnotationsRequest,
  fetchTaskDetailRequest,
  startTaskRequest,
} from "../../../feature/annotator/annotatorSlice";
import {
  buildTaskProgressStorageKey,
  buildTaskStorageKeys,
} from "../../../constant/unifiedAnnotation/storageKeys";
import { toIdKey } from "../../../util/unifiedAnnotation/annotationResultUtils";
import {
  loadTaskMetaFromSession,
  loadTaskStartedAt,
  saveTaskMetaToSession,
  saveTaskStartedAt,
} from "../../../util/unifiedAnnotation/storageUtils";
import {
  UnifiedAnnotationErrorState,
  UnifiedAnnotationLoadingState,
  UnifiedAnnotationNoCurrentItemState,
  UnifiedAnnotationReadOnlyEmptyState,
} from "./components/UnifiedAnnotationStates";
import UnifiedAnnotationWorkspace from "./components/UnifiedAnnotationWorkspace";
import { useUnifiedAnnotationHandlers } from "../../../hooks/useUnifiedAnnotationHandlers";
import { useUnifiedAnnotationCanvasState } from "../../../hooks/useUnifiedAnnotationCanvasState";
import { hydrateCanvasState } from "../../../helper/canvasStateHelper";

const UnifiedAnnotationPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { taskId } = useParams();
  const location = useLocation();
  const routeState = location.state || {};
  const persistedTaskMeta = useMemo(
    () => loadTaskMetaFromSession(taskId),
    [taskId],
  );

  // localStorage keys scoped per task
  const STORAGE_KEYS = buildTaskStorageKeys(taskId);
  const PROGRESS_STORAGE_KEY = buildTaskProgressStorageKey(taskId);

  const imgRef = useRef(null);
  const [hasInitialized, setHasInitialized] = useState(false);
  const syncedItemIdRef = useRef(null);
  const hasSeenMyAnnotationsLoading = useRef(false);
  const hasRequestedInProgressSync = useRef(false);
  const requestedDatasetFilesIdRef = useRef(null);
  const taskStartedAtRef = useRef(null);
  const [imgSize, setImgSize] = useState({ width: 800, height: 600 });
  const [apiError, setApiError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [canvasDataItems, setCanvasDataItems] = useState([]);
  const [canvasLabelSchema, setCanvasLabelSchema] = useState([]);
  const [canvasCurrentItemIndex, setCanvasCurrentItemIndex] = useState(0);
  const [canvasHydratedTaskId, setCanvasHydratedTaskId] = useState(null);
  const [canvasAnnotationType, setCanvasAnnotationType] = useState("");
  const [canvasSelectedLabels, setCanvasSelectedLabels] = useState([]);
  const [canvasAnnotations, setCanvasAnnotations] = useState([]);

  const {
    myAnnotations,
    myAnnotationsLoading,
    myAnnotationsError,
    rejectedAnnotationsByTaskId,
    rejectedAnnotationsLoadingByTaskId,
    rejectedAnnotationsErrorByTaskId,
    taskDetailById,
    taskDetailLoadingById,
    taskDetailErrorById,
  } = useSelector((state) => state.annotator);

  const { projectDetail } = useSelector((state) => state.project);
  const { fileItems, filesLoading, filesError } = useSelector(
    (state) => state.project.managerDatasets,
  );

  const taskDetail = taskDetailById?.[taskId] || null;
  const taskDetailLoading = taskDetailLoadingById?.[taskId] || false;
  const taskDetailError = taskDetailErrorById?.[taskId] || null;

  const readOnly =
    routeState.readOnly ??
    persistedTaskMeta?.readOnly ??
    false;
  const projectId =
    routeState.projectId ||
    persistedTaskMeta?.projectId ||
    taskDetail?.projectId ||
    null;
  const datasetId =
    routeState.datasetId ||
    persistedTaskMeta?.datasetId ||
    taskDetail?.datasetId ||
    null;
  const resolvedDatasetId = datasetId || projectDetail.datasets?.[0]?.id || null;
  const taskStatusRaw =
    routeState.taskStatus ||
    persistedTaskMeta?.taskStatus ||
    taskDetail?.status ||
    "";
  const normalizedTaskStatus = String(taskStatusRaw || "").toUpperCase();
  const isReworkMode = !readOnly && normalizedTaskStatus === "REWORK_REQUIRED";
  const canStartTask = normalizedTaskStatus === "ASSIGNED";
  const shouldMarkInProgress =
    Boolean(
      routeState.shouldMarkInProgress ??
        persistedTaskMeta?.shouldMarkInProgress ??
        canStartTask,
    ) && canStartTask;
  const routeProjectId = routeState.projectId || null;
  const routeDatasetId = routeState.datasetId || null;
  const routeTaskStatus = routeState.taskStatus || null;
  const routeBackTarget = routeState.backTarget || null;
  const routeHasReadOnly = Object.prototype.hasOwnProperty.call(
    routeState,
    "readOnly",
  );
  const backTarget =
    routeBackTarget || persistedTaskMeta?.backTarget || (readOnly ? "history" : "tasks");
  const hasHydratedCurrentTask =
    String(canvasHydratedTaskId ?? "") === String(taskId ?? "");
  const hasRejectedAnnotationsLoaded = Object.prototype.hasOwnProperty.call(
    rejectedAnnotationsByTaskId || {},
    taskId,
  );
  const rejectedAnnotations = rejectedAnnotationsByTaskId?.[taskId] || [];
  const rejectedAnnotationsLoading =
    rejectedAnnotationsLoadingByTaskId?.[taskId] ||
    (isReworkMode && !hasRejectedAnnotationsLoaded);
  const rejectedAnnotationsError =
    rejectedAnnotationsErrorByTaskId?.[taskId] || null;
  const effectiveDataItems = hasHydratedCurrentTask ? canvasDataItems : [];
  const effectiveLabelSchema = hasHydratedCurrentTask ? canvasLabelSchema : [];
  const effectiveCurrentItemIndex = canvasCurrentItemIndex;
  const currentItem =
    effectiveDataItems[effectiveCurrentItemIndex] || effectiveDataItems[0] || null;
  const effectiveAnnotationType = readOnly
    ? currentItem?.annotationType || effectiveLabelSchema[0]?.type || ""
    : canvasAnnotationType;
  const effectiveSelectedLabels = readOnly
    ? currentItem?.selectedLabels || []
    : canvasSelectedLabels;

  const handleCanvasHydrated = useCallback(
    ({ items = [], schemas = [], currentItemIndex = 0 } = {}) => {
      hydrateCanvasState({
        taskId,
        setDataItems: setCanvasDataItems,
        setLabelSchema: setCanvasLabelSchema,
        setCurrentItemIndex: setCanvasCurrentItemIndex,
        setHydratedTaskId: setCanvasHydratedTaskId,
        items,
        schemas,
        currentItemIndex,
      });
      setCanvasAnnotationType("");
      setCanvasSelectedLabels([]);
      setCanvasAnnotations([]);
    },
    [taskId],
  );

  const handleCanvasCurrentItemIndexChange = useCallback((nextOrUpdater) => {
    setCanvasCurrentItemIndex(nextOrUpdater);
  }, []);

  useEffect(() => {
    if (readOnly) return;
    const currentStartedAt = loadTaskStartedAt(taskId);
    if (currentStartedAt) {
      taskStartedAtRef.current = currentStartedAt;
      return;
    }

    const now = Date.now();
    taskStartedAtRef.current = now;
    saveTaskStartedAt(taskId, now);
  }, [readOnly, taskId]);

  useEffect(() => {
    if (routeHasReadOnly && Boolean(routeState.readOnly)) return;

    if (
      !routeProjectId &&
      !routeDatasetId &&
      !routeTaskStatus &&
      !routeHasReadOnly &&
      !routeBackTarget
    ) {
      return;
    }

    const nextMeta = {
      projectId: routeProjectId ?? persistedTaskMeta?.projectId ?? null,
      datasetId: routeDatasetId ?? persistedTaskMeta?.datasetId ?? null,
      taskStatus: routeTaskStatus ?? persistedTaskMeta?.taskStatus ?? null,
      backTarget: routeBackTarget ?? persistedTaskMeta?.backTarget ?? null,
      readOnly: routeHasReadOnly
        ? Boolean(routeState.readOnly)
        : persistedTaskMeta?.readOnly ?? false,
      shouldMarkInProgress:
        routeState.shouldMarkInProgress ??
        persistedTaskMeta?.shouldMarkInProgress ??
        false,
    };

    saveTaskMetaToSession(taskId, nextMeta);
  }, [
    persistedTaskMeta?.backTarget,
    persistedTaskMeta?.datasetId,
    persistedTaskMeta?.projectId,
    persistedTaskMeta?.readOnly,
    persistedTaskMeta?.shouldMarkInProgress,
    persistedTaskMeta?.taskStatus,
    routeDatasetId,
    routeBackTarget,
    routeHasReadOnly,
    routeProjectId,
    routeState.readOnly,
    routeState.shouldMarkInProgress,
    routeTaskStatus,
    taskId,
  ]);

  useEffect(() => {
    if (taskDetail || taskDetailLoading) return;
    if (!readOnly && projectId && taskStatusRaw) return;

    dispatch(fetchTaskDetailRequest({ taskId }));
  }, [
    dispatch,
    projectId,
    readOnly,
    taskDetail,
    taskDetailLoading,
    taskId,
    taskStatusRaw,
  ]);

  useEffect(() => {
    if (!isReworkMode) return;
    dispatch(fetchRejectedAnnotationsRequest({ taskId }));
  }, [dispatch, isReworkMode, taskId]);

  useEffect(() => {
    if (readOnly && myAnnotationsLoading) {
      hasSeenMyAnnotationsLoading.current = true;
    }
  }, [readOnly, myAnnotationsLoading]);

  useEffect(() => {
    if (readOnly) return;
    if (hasRequestedInProgressSync.current) return;
    if (!projectId) return;
    if (taskDetailLoading) return;
    if (projectDetail.loading) return;

    if (!shouldMarkInProgress) return;

    hasRequestedInProgressSync.current = true;
    dispatch(
      startTaskRequest({
        taskId,
      }),
    );
  }, [
    dispatch,
    projectId,
    projectDetail.loading,
    readOnly,
    shouldMarkInProgress,
    taskId,
    taskDetailLoading,
  ]);

  const {
    boundingBoxes,
    polygons,
    selectedBoxId,
    selectedPolygonId,
    activeBoxLabelId,
    activePolygonLabelId,
    setSelectedBoxIdLocal,
    setSelectedPolygonIdLocal,
    setActiveBoxLabelId,
    setActivePolygonLabelId,
    updateBoundingBoxes,
    updatePolygons,
    annotatedCount,
    progress,
  } = useUnifiedAnnotationCanvasState({
    dispatch,
    taskId,
    readOnly,
    projectId,
    resolvedDatasetId,
    projectDetail,
    fileItems,
    filesLoading,
    isReworkMode,
    reworkAnnotations: rejectedAnnotations,
    reworkAnnotationsLoading: rejectedAnnotationsLoading,
    myAnnotations,
    myAnnotationsLoading,
    dataItems: effectiveDataItems,
    currentItemIndex: effectiveCurrentItemIndex,
    labelSchema: effectiveLabelSchema,
    annotations: canvasAnnotations,
    setAnnotations: setCanvasAnnotations,
    setAnnotationType: setCanvasAnnotationType,
    setSelectedLabels: setCanvasSelectedLabels,
    STORAGE_KEYS,
    PROGRESS_STORAGE_KEY,
    hasInitialized,
    setHasInitialized,
    requestedDatasetFilesIdRef,
    hasSeenMyAnnotationsLoadingRef: hasSeenMyAnnotationsLoading,
    syncedItemIdRef,
    setApiError,
    onHydrated: handleCanvasHydrated,
  });
  const externalApiError =
    (readOnly ? myAnnotationsError : filesError) ||
    (isReworkMode ? rejectedAnnotationsError : null) ||
    taskDetailError ||
    null;
  const resolvedApiError = apiError || externalApiError;

  const {
    handleAnnotationTypeChange,
    handleLabelSelect,
    handleBoundingBoxDelete,
    handlePolygonDelete,
    handleBoxLabelAssign,
    handlePolygonLabelAssign,
    handleClearSelection,
    handlePreviousItem,
    handleNextItem,
    handleSubmitAnnotation,
  } = useUnifiedAnnotationHandlers({
    dispatch,
    navigate,
    readOnly,
    isReworkMode,
    backTarget,
    submitting,
    setSubmitting,
    projectId,
    projectDetail,
    taskId,
    setCurrentItemIndex: handleCanvasCurrentItemIndexChange,
    setDataItems: setCanvasDataItems,
    setLabelSchema: setCanvasLabelSchema,
    dataItems: effectiveDataItems,
    currentItem,
    annotationType: effectiveAnnotationType,
    setAnnotationType: setCanvasAnnotationType,
    selectedLabels: effectiveSelectedLabels,
    setSelectedLabels: setCanvasSelectedLabels,
    labelSchema: effectiveLabelSchema,
    boundingBoxes,
    polygons,
    updateBoundingBoxes,
    updatePolygons,
    setSelectedBoxIdLocal,
    setSelectedPolygonIdLocal,
    setActiveBoxLabelId,
    setActivePolygonLabelId,
    taskStartedAtRef,
    STORAGE_KEYS,
    PROGRESS_STORAGE_KEY,
  });

  const handleImageLoad = () => {
    if (!imgRef.current) return;
    setImgSize({
      width: imgRef.current.offsetWidth,
      height: imgRef.current.offsetHeight,
    });
  };

  // --- Derived ---
  const currentItemBoxes = currentItem
    ? boundingBoxes.filter(
        (box) => toIdKey(box.itemId) === toIdKey(currentItem.id),
      )
    : [];
  const currentItemPolygons = currentItem
    ? polygons.filter(
        (polygon) => toIdKey(polygon.itemId) === toIdKey(currentItem.id),
      )
    : [];
  const activeBoxLabel =
    effectiveLabelSchema
      .flatMap((schema) => schema.labels || [])
      .find((label) => String(label.id) === String(activeBoxLabelId)) || null;
  const activePolygonLabel =
    effectiveLabelSchema
      .flatMap((schema) => schema.labels || [])
      .find((label) => String(label.id) === String(activePolygonLabelId)) ||
    null;
  const isTypeLocked =
    currentItemBoxes.length > 0 ||
    currentItemPolygons.length > 0 ||
    effectiveSelectedLabels.length > 0;
  const totalCount = effectiveDataItems.length;

  const isInitialLoading = !hasInitialized && !resolvedApiError;

  if (isInitialLoading) return <UnifiedAnnotationLoadingState />;

  if (resolvedApiError) {
    return <UnifiedAnnotationErrorState apiError={resolvedApiError} />;
  }

  if (readOnly && hasInitialized && !currentItem) {
    return (
      <UnifiedAnnotationReadOnlyEmptyState
        taskId={taskId}
        backTarget={backTarget}
      />
    );
  }

  if (!currentItem) {
    return (
      <UnifiedAnnotationNoCurrentItemState
        taskId={taskId}
        readOnly={readOnly}
        backTarget={backTarget}
      />
    );
  }

  return (
    <UnifiedAnnotationWorkspace
      taskId={taskId}
      annotatedCount={annotatedCount}
      totalCount={totalCount}
      progress={progress}
      readOnly={readOnly}
      backTarget={backTarget}
      currentItem={currentItem}
      currentItemIndex={effectiveCurrentItemIndex}
      annotationType={effectiveAnnotationType}
      imgRef={imgRef}
      imgSize={imgSize}
      handleImageLoad={handleImageLoad}
      boundingBoxes={boundingBoxes}
      polygons={polygons}
      selectedBoxId={selectedBoxId}
      selectedPolygonId={selectedPolygonId}
      labelSchema={effectiveLabelSchema}
      updateBoundingBoxes={updateBoundingBoxes}
      updatePolygons={updatePolygons}
      setSelectedBoxIdLocal={setSelectedBoxIdLocal}
      setSelectedPolygonIdLocal={setSelectedPolygonIdLocal}
      activeBoxLabel={activeBoxLabel}
      activePolygonLabel={activePolygonLabel}
      handlePreviousItem={handlePreviousItem}
      handleNextItem={handleNextItem}
      handleClearSelection={handleClearSelection}
      handleSubmitAnnotation={handleSubmitAnnotation}
      submitting={submitting}
      isTypeLocked={isTypeLocked}
      selectedLabels={effectiveSelectedLabels}
      handleAnnotationTypeChange={handleAnnotationTypeChange}
      handleLabelSelect={handleLabelSelect}
      handleBoundingBoxDelete={handleBoundingBoxDelete}
      handlePolygonDelete={handlePolygonDelete}
      handleBoxLabelAssign={handleBoxLabelAssign}
      handlePolygonLabelAssign={handlePolygonLabelAssign}
    />
  );
};

export default UnifiedAnnotationPage;
