import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  setAnnotationType,
  nextItem,
  previousItem,
  setCurrentItem,
  setDataItems,
  setLabelSchema,
  addSelectedLabel,
  removeSelectedLabel,
  clearSelectedLabels,
  setCurrentItemIndex,
  setAnnotations,
  resetAnnotator,
  fetchMyAnnotationsRequest,
  fetchTaskDetailRequest,
  clearMyAnnotations,
  saveAnnotationRequest,
  updateTaskStatusRequest,
} from "../../../feature/annotator/annotatorSlice";
import {
  fetchDatasetFilesRequest,
  fetchProjectDetailRequest,
  clearDatasetFiles,
} from "../../../feature/project/projectSlice";
import AnnotationPageHeader from "./components/AnnotationPageHeader";
import ImageNavBar from "./components/ImageNavBar";
import ImageContainer from "./components/ImageContainer/ImageContainer";
import AnnotationActionBar from "./components/AnnotationActionBar";
import AnnotationSidebar from "./components/AnnotationSidebar/AnnotationSidebar";
import {
  buildCocoBoundingBoxResult,
  buildCocoClassificationResult,
  buildCocoPolygonResult,
  isCocoResultData,
  parseCocoResultData,
} from "../../../helper/cocoAnnotationHelper";

// localStorage helpers
const loadFromStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors (quota/private mode).
  }
};

const loadTaskMetaFromSession = (taskId) => {
  try {
    const raw = sessionStorage.getItem(`snaplabel_task_meta_${taskId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveTaskMetaToSession = (taskId, value) => {
  try {
    sessionStorage.setItem(`snaplabel_task_meta_${taskId}`, JSON.stringify(value));
  } catch {
    // Ignore sessionStorage write errors.
  }
};

const loadTaskStartedAt = (taskId) => {
  try {
    const raw = localStorage.getItem(`snaplabel_task_started_at_${taskId}`);
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
};

const saveTaskStartedAt = (taskId, value) => {
  try {
    localStorage.setItem(`snaplabel_task_started_at_${taskId}`, String(value));
  } catch {
    // Ignore localStorage write errors.
  }
};

const clearTaskStartedAt = (taskId) => {
  try {
    localStorage.removeItem(`snaplabel_task_started_at_${taskId}`);
  } catch {
    // Ignore localStorage remove errors.
  }
};

const buildClassificationResult = (item, labelSchema) =>
  buildCocoClassificationResult(item, item.selectedLabels || [], labelSchema);

const buildBoundingBoxResult = (item, boundingBoxes, labelSchema) =>
  buildCocoBoundingBoxResult(item, boundingBoxes, labelSchema);

const buildPolygonResult = (item, polygons, labelSchema) =>
  buildCocoPolygonResult(item, polygons, labelSchema);

const toIdKey = (value) => String(value ?? "");
const hasAssignedLabel = (shape) =>
  shape?.labelId !== null && shape?.labelId !== undefined;

const collectItemAnnotationStats = (item, boundingBoxes, polygons) => {
  const itemKey = toIdKey(item?.id);
  const hasLabels = (item?.selectedLabels || []).length > 0;
  const itemBoxes = (boundingBoxes || []).filter(
    (box) => toIdKey(box?.itemId) === itemKey,
  );
  const itemPolygons = (polygons || []).filter(
    (polygon) => toIdKey(polygon?.itemId) === itemKey,
  );
  const hasLabeledBoxes = itemBoxes.some((box) => hasAssignedLabel(box));
  const hasLabeledPolygons = itemPolygons.some(
    (polygon) =>
      hasAssignedLabel(polygon) &&
      Array.isArray(polygon.points) &&
      polygon.points.length >= 3,
  );

  return {
    hasLabels,
    hasLabeledBoxes,
    hasLabeledPolygons,
    hasAnyBoxes: itemBoxes.length > 0,
    hasAnyPolygons: itemPolygons.length > 0,
  };
};

const resolveItemAnnotationType = (item, boundingBoxes, polygons) => {
  const explicitType = String(item?.annotationType || "").toLowerCase();
  if (
    explicitType === "classification" ||
    explicitType === "bounding_box" ||
    explicitType === "polygon"
  ) {
    return explicitType;
  }

  const stats = collectItemAnnotationStats(item, boundingBoxes, polygons);
  if (stats.hasLabeledPolygons || stats.hasAnyPolygons) return "polygon";
  if (stats.hasLabeledBoxes || stats.hasAnyBoxes) return "bounding_box";
  if (stats.hasLabels) return "classification";
  return "";
};

const hasItemAnnotation = (item, boundingBoxes, polygons) => {
  const itemType = resolveItemAnnotationType(item, boundingBoxes, polygons);
  const stats = collectItemAnnotationStats(item, boundingBoxes, polygons);

  if (itemType === "bounding_box") return stats.hasLabeledBoxes;
  if (itemType === "polygon") return stats.hasLabeledPolygons;
  if (itemType === "classification") return stats.hasLabels;
  return stats.hasLabels || stats.hasLabeledBoxes || stats.hasLabeledPolygons;
};

const collectUnlabeledShapeStats = (item, boundingBoxes, polygons) => {
  const itemKey = toIdKey(item?.id);
  const unlabeledBoxes = (boundingBoxes || []).filter(
    (box) => toIdKey(box?.itemId) === itemKey && !hasAssignedLabel(box),
  ).length;
  const unlabeledPolygons = (polygons || []).filter(
    (polygon) =>
      toIdKey(polygon?.itemId) === itemKey &&
      Array.isArray(polygon?.points) &&
      polygon.points.length >= 3 &&
      !hasAssignedLabel(polygon),
  ).length;

  return {
    unlabeledBoxes,
    unlabeledPolygons,
    hasUnlabeledShapes: unlabeledBoxes > 0 || unlabeledPolygons > 0,
  };
};

const resolveLatestShapeIdForItem = (shapes, itemId) => {
  const itemKey = toIdKey(itemId);
  const currentItemShapes = (shapes || []).filter(
    (shape) => toIdKey(shape?.itemId) === itemKey,
  );
  if (currentItemShapes.length === 0) return null;
  return currentItemShapes[currentItemShapes.length - 1]?.id ?? null;
};

const buildItemResultData = (item, boundingBoxes, polygons, labelSchema) => {
  const itemType = resolveItemAnnotationType(item, boundingBoxes, polygons);

  if (itemType === "bounding_box") {
    const result = buildBoundingBoxResult(item, boundingBoxes, labelSchema);
    return Array.isArray(result?.annotations) && result.annotations.length > 0
      ? result
      : {};
  }

  if (itemType === "polygon") {
    const result = buildPolygonResult(item, polygons, labelSchema);
    return Array.isArray(result?.annotations) && result.annotations.length > 0
      ? result
      : {};
  }

  if (itemType === "classification") {
    const result = buildClassificationResult(item, labelSchema);
    return Array.isArray(result?.labelIds) && result.labelIds.length > 0
      ? result
      : {};
  }

  return {};
};

const isBoundingBoxResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") return false;
  if (isCocoResultData(resultData)) {
    const parsed = parseCocoResultData(resultData);
    return parsed?.annotationType === "bounding_box";
  }
  if (resultData.type === "bounding_box") return true;
  const hasBoxesArray =
    Array.isArray(resultData.boxes) && resultData.boxes.length > 0;
  const hasDirectCoords =
    resultData.x !== undefined &&
    resultData.y !== undefined &&
    resultData.width !== undefined &&
    resultData.height !== undefined;
  return hasBoxesArray || hasDirectCoords;
};

const isPolygonResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") return false;
  if (isCocoResultData(resultData)) {
    const parsed = parseCocoResultData(resultData);
    return parsed?.annotationType === "polygon";
  }
  if (String(resultData.type || "").toLowerCase() === "polygon") return true;
  if (Array.isArray(resultData.polygons) && resultData.polygons.length > 0) return true;
  return Array.isArray(resultData.points) && resultData.points.length > 0;
};

const UnifiedAnnotationPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { taskId } = useParams();
  const location = useLocation();
  const routeState = location.state || {};
  const [persistedTaskMeta, setPersistedTaskMeta] = useState(() =>
    loadTaskMetaFromSession(taskId),
  );

  // localStorage keys scoped per task
  const STORAGE_KEYS = {
    boxes: `snaplabel_boxes_${taskId}`,
    polygons: `snaplabel_polygons_${taskId}`,
    annotations: `snaplabel_annotations_${taskId}`,
    labeledItems: `snaplabel_labeled_items_${taskId}`,
  };

  const imgRef = useRef(null);
  const hasInitialized = useRef(false);
  const syncedItemIdRef = useRef(null);
  const hasSeenMyAnnotationsLoading = useRef(false);
  const hasRequestedInProgressSync = useRef(false);
  const requestedDatasetFilesIdRef = useRef(null);
  const taskStartedAtRef = useRef(loadTaskStartedAt(taskId) || Date.now());
  const [imgSize, setImgSize] = useState({ width: 800, height: 600 });
  const [apiError, setApiError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    currentItem,
    currentItemIndex,
    dataItems,
    annotationType,
    selectedLabels,
    labelSchema,
    annotations,
    myAnnotations,
    myAnnotationsLoading,
    myAnnotationsError,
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
    (String(taskDetail?.status || "").toUpperCase() === "APPROVED");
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
  const shouldMarkInProgress =
    routeState.shouldMarkInProgress ??
    persistedTaskMeta?.shouldMarkInProgress ??
    (["ASSIGNED", "REJECTED"].includes(String(taskStatusRaw).toUpperCase()));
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

  const projectEndDate = projectDetail.project?.endDate || null;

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

    setPersistedTaskMeta(nextMeta);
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
    if (projectId && taskStatusRaw) return;

    dispatch(fetchTaskDetailRequest({ taskId }));
  }, [dispatch, projectId, taskDetail, taskDetailLoading, taskId, taskStatusRaw]);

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
      updateTaskStatusRequest({
        taskId,
        status: "IN_PROGRESS",
        dueDate: projectEndDate,
      }),
    );
  }, [
    dispatch,
    projectId,
    projectDetail.loading,
    projectEndDate,
    readOnly,
    shouldMarkInProgress,
    taskId,
    taskDetailLoading,
  ]);

  useEffect(() => {
    if (readOnly && myAnnotationsError) {
      setApiError(myAnnotationsError);
    }
  }, [readOnly, myAnnotationsError]);

  useEffect(() => {
    if (taskDetailError) {
      setApiError(taskDetailError);
    }
  }, [taskDetailError]);

  useEffect(() => {
    if (filesError) {
      setApiError(filesError);
    }
  }, [filesError]);

  // shape annotations chỉ lưu local + localStorage, không dùng Redux
  const [boundingBoxes, setBoundingBoxesLocal] = useState([]);
  const [polygons, setPolygonsLocal] = useState([]);
  const [selectedBoxId, setSelectedBoxIdLocal] = useState(null);
  const [selectedPolygonId, setSelectedPolygonIdLocal] = useState(null);
  const [activeBoxLabelId, setActiveBoxLabelId] = useState(null);
  const [activePolygonLabelId, setActivePolygonLabelId] = useState(null);

  const progress =
    dataItems.length === 0
      ? 0
      : (() => {
          const annotatedIds = new Set([
            ...annotations.map((a) => a.itemId),
            ...dataItems
              .filter((item) => hasItemAnnotation(item, boundingBoxes, polygons))
              .map((item) => item.id),
          ]);
          return Math.round((annotatedIds.size / dataItems.length) * 100);
        })();

  // Lưu progress vào localStorage mỗi khi annotations / dataItems / shapes thay đổi
  useEffect(() => {
    if (readOnly) return;
    if (dataItems.length === 0) return;
    const annotatedCount = new Set([
      ...annotations.map((a) => a.itemId),
      ...dataItems
        .filter((item) => hasItemAnnotation(item, boundingBoxes, polygons))
        .map((item) => item.id),
    ]).size;
    saveToStorage(`snaplabel_progress_${taskId}`, {
      completedItems: annotatedCount,
      itemsCount: dataItems.length,
    });
  }, [annotations, dataItems, boundingBoxes, polygons]); // eslint-disable-line

  const updateBoundingBoxes = (newBoxes) => {
    setBoundingBoxesLocal(newBoxes);
    if (readOnly) return;
    if (newBoxes.length === 0) {
      localStorage.removeItem(`snaplabel_boxes_${taskId}`);
    } else {
      saveToStorage(`snaplabel_boxes_${taskId}`, newBoxes);
    }
  };

  const updatePolygons = (newPolygons) => {
    setPolygonsLocal(newPolygons);
    if (readOnly) return;
    if (newPolygons.length === 0) {
      localStorage.removeItem(`snaplabel_polygons_${taskId}`);
    } else {
      saveToStorage(`snaplabel_polygons_${taskId}`, newPolygons);
    }
  };

  // Nếu projects chưa load, fetch lại
  useEffect(() => {
    if (projectId) {
      dispatch(fetchProjectDetailRequest({ projectId }));
      if (readOnly) {
        dispatch(
          fetchMyAnnotationsRequest({
            projectId,
            pageSize: 200,
          }),
        );
      }
    }
    // Cleanup khi rời trang: clear data để lần sau vào project khác load lại đúng
    return () => {
      dispatch(resetAnnotator());
      dispatch(clearDatasetFiles());
      dispatch(clearMyAnnotations());
    };
  }, [dispatch, projectId, readOnly, taskId]);

  // Khi projectDetail đã load xong, fetch dataset files theo dataset hiện tại
  useEffect(() => {
    if (!projectId) return;
    if (projectDetail.loading) return;
    if (filesLoading) return;
    const dsId = resolvedDatasetId;
    if (dsId) {
      if (String(requestedDatasetFilesIdRef.current) === String(dsId)) return;
      requestedDatasetFilesIdRef.current = String(dsId);
      dispatch(fetchDatasetFilesRequest({ datasetId: dsId }));
    }
  }, [
    dispatch,
    filesLoading,
    projectDetail.loading,
    projectId,
    resolvedDatasetId,
  ]);

  // Khởi tạo dataItems từ fileItems (Redux) và labelSchemas từ project
  useEffect(() => {
    if (dataItems.length > 0) return;
    if (!projectId) return;
    if (projectDetail.loading) return;
    if (!projectDetail.project) return;
    if (readOnly) {
      if (resolvedDatasetId) {
        if (
          String(requestedDatasetFilesIdRef.current) !==
          String(resolvedDatasetId)
        ) {
          return;
        }
        if (filesLoading) return;
      }
      // Chế độ xem lại: chờ myAnnotations + projectDetail load xong
      if (myAnnotationsLoading) return;
      // Tránh show "No annotations" sớm trước khi request đầu tiên hoàn tất
      if (!hasSeenMyAnnotationsLoading.current && myAnnotations.length === 0) return;
    } else {
      // Chế độ chỉnh sửa: chờ fileItems từ dataset
      if (fileItems.length === 0) return;
    }

    const loadData = async () => {
      setApiError(null);
      try {
        const datasetItemIdSet = new Set(
          (fileItems || []).map((file) => String(file.id)),
        );
        const scopedMyAnnotations =
          readOnly && resolvedDatasetId
            ? myAnnotations.filter((annot) =>
                datasetItemIdSet.has(String(annot.dataItemId)),
              )
            : myAnnotations;

        // Dùng fileItems từ Redux (chỉ chế độ chỉnh sửa) hoặc myAnnotations (chế độ xem lại)
        const items = readOnly
          ? scopedMyAnnotations.map((annot) => ({
              id: annot.dataItemId,
              imageUrl: annot.dataItemFileUrl,
              filename: annot.dataItemFileName || `file-${annot.dataItemId}`,
              status: "pending",
              annotationType: "",
              selectedLabels: [],
            }))
          : fileItems.map((file) => ({
              id: file.id,
              imageUrl: file.fileUrl,
              filename: file.fileName || `file-${file.id}`,
              status: "pending",
              annotationType: "",
              selectedLabels: [],
            }));

        // Dùng labelSchemas từ projectDetail (schemas + labelsMap)
        const schemasWithLabels = (projectDetail.schemas || []).map(
          (schema) => ({
            id: schema.id,
            name: schema.schemaName,
            type: schema.annotationType?.toLowerCase() || "",
            labels: (projectDetail.labelsMap?.[schema.id] || []).map((l) => ({
              id: l.id,
              name: l.labelName,
              color: l.colorCode || "#6366f1",
              shortcutKey: l.shortcutKey,
            })),
          }),
        );

        const autoType = schemasWithLabels[0]?.type || "";

        // --- Read-only: load from Redux state ---
        if (readOnly && projectId) {
          const apiAnnotations = scopedMyAnnotations;

          const allLabels = schemasWithLabels.flatMap((s) =>
            s.labels.map((l) => ({ ...l, schemaId: s.id })),
          );
          const externalLabelById = new Map(
            allLabels.map((label) => [
              String(label.id),
              {
                id: label.id,
                name: label.name,
                color: label.color,
              },
            ]),
          );
          const resolveToSelectedLabel = (category) => {
            const found = allLabels.find(
              (label) =>
                String(label.id) === String(category?.id) ||
                String(label.name).toLowerCase() ===
                  String(category?.name || "").toLowerCase(),
            );
            if (!found) return null;
            return {
              schemaId: found.schemaId,
              labelId: found.id,
            };
          };

          const hydratedItems = items.map((item) => {
            const annot = apiAnnotations.find((a) => a.dataItemId === item.id);
            if (!annot) return item;
            const rd = annot.resultData || {};
            const parsedCoco = parseCocoResultData(rd, { externalLabelById });
            if (parsedCoco) {
              if (parsedCoco.annotationType === "classification") {
                return {
                  ...item,
                  annotationType: "classification",
                  selectedLabels: (parsedCoco.selectedCategories || [])
                    .map(resolveToSelectedLabel)
                    .filter(Boolean),
                };
              }
              return {
                ...item,
                annotationType: parsedCoco.annotationType,
                selectedLabels: [],
              };
            }

            const type = rd.type;
            const isBoundingData = isBoundingBoxResultData(rd);
            const isPolygonData = isPolygonResultData(rd);
            if (isPolygonData) {
              return {
                ...item,
                annotationType: "polygon",
                selectedLabels: [],
              };
            }
            if (isBoundingData) {
              return {
                ...item,
                annotationType: "bounding_box",
                selectedLabels: [],
              };
            }
            if (
              type === "classification" ||
              Array.isArray(rd.labels) ||
              (rd.label && !isBoundingData)
            ) {
              let selectedLabels = [];
              if (Array.isArray(rd.labels)) {
                selectedLabels = rd.labels
                  .map((l) => {
                    const found = allLabels.find(
                      (al) => al.id === l.labelId || al.name === l.labelName,
                    );
                    return found
                      ? { schemaId: found.schemaId, labelId: found.id }
                      : null;
                  })
                  .filter(Boolean);
              } else if (rd.label) {
                const found = allLabels.find((al) => al.name === rd.label);
                if (found)
                  selectedLabels = [
                    { schemaId: found.schemaId, labelId: found.id },
                  ];
              }
              return {
                ...item,
                annotationType: "classification",
                selectedLabels,
              };
            }
            return item;
          });

          const hydratedBoxes = [];
          const hydratedPolygons = [];
          apiAnnotations.forEach((annot) => {
            const item = items.find((i) => i.id === annot.dataItemId);
            if (!item) return;
            const rd = annot.resultData || {};
            const parsedCoco = parseCocoResultData(rd, { externalLabelById });

            if (parsedCoco?.annotationType === "polygon") {
              parsedCoco.polygons.forEach((polygon, index) => {
                const found = allLabels.find(
                  (label) =>
                    String(label.id) === String(polygon.labelId) ||
                    String(label.name).toLowerCase() ===
                      String(polygon.label || "").toLowerCase(),
                );
                hydratedPolygons.push({
                  id: `api-poly-${annot.id}-${index}`,
                  itemId: item.id,
                  points: polygon.points || [],
                  labelId: found?.id ?? polygon.labelId ?? null,
                  name:
                    found?.name ||
                    polygon.name ||
                    polygon.label ||
                    `Polygon ${index + 1}`,
                  color: polygon.color || found?.color || "#10b981",
                });
              });
              return;
            }

            if (parsedCoco?.annotationType === "bounding_box") {
              parsedCoco.boundingBoxes.forEach((box, index) => {
                const found = allLabels.find(
                  (label) =>
                    String(label.id) === String(box.labelId) ||
                    String(label.name).toLowerCase() ===
                      String(box.label || "").toLowerCase(),
                );
                hydratedBoxes.push({
                  id: `api-${annot.id}-${index}`,
                  itemId: item.id,
                  x: box.x ?? 0,
                  y: box.y ?? 0,
                  width: box.width ?? 0,
                  height: box.height ?? 0,
                  labelId: found?.id ?? box.labelId ?? null,
                  name:
                    found?.name ||
                    box.name ||
                    box.label ||
                    `Box ${index + 1}`,
                  color: box.color || found?.color || "#ef4444",
                });
              });
              return;
            }

            if (isPolygonResultData(rd)) {
              const polygonSource = Array.isArray(rd.polygons) ? rd.polygons : [rd];
              polygonSource.forEach((polygon, index) => {
                const points = (Array.isArray(polygon.points) ? polygon.points : [])
                  .map((point) => {
                    if (Array.isArray(point) && point.length >= 2) {
                      return {
                        x: Number(point[0] ?? 0),
                        y: Number(point[1] ?? 0),
                      };
                    }
                    if (point && typeof point === "object") {
                      return {
                        x: Number(point.x ?? 0),
                        y: Number(point.y ?? 0),
                      };
                    }
                    return null;
                  })
                  .filter(Boolean);
                if (points.length < 3) return;
                const found = allLabels.find(
                  (label) =>
                    label.id === polygon.labelId ||
                    label.name === polygon.label,
                );
                hydratedPolygons.push({
                  id: `api-poly-${annot.id}-${index}`,
                  itemId: item.id,
                  points,
                  labelId: found?.id ?? polygon.labelId ?? null,
                  name:
                    found?.name ||
                    polygon.label ||
                    `Polygon ${index + 1}`,
                  color: polygon.color || found?.color || "#10b981",
                });
              });
              return;
            }
            if (!isBoundingBoxResultData(rd)) return;

            const mapBox = (box, idx) => {
              const found = allLabels.find(
                (al) => al.id === box.labelId || al.name === box.label,
              );
              return {
                id: `api-${annot.id}-${idx}`,
                itemId: item.id,
                x: box.x ?? 0,
                y: box.y ?? 0,
                width: box.width ?? 0,
                height: box.height ?? 0,
                labelId: found?.id,
                name: found?.name || box.label || `Box ${idx + 1}`,
                color: box.color || found?.color || "#ef4444",
              };
            };
            if (Array.isArray(rd.boxes)) {
              rd.boxes.forEach((box, idx) =>
                hydratedBoxes.push(mapBox(box, idx)),
              );
            } else {
              hydratedBoxes.push(mapBox(rd, 0));
            }
          });

          dispatch(setDataItems(hydratedItems));
          dispatch(setLabelSchema(schemasWithLabels));
          if (hydratedItems.length > 0) {
            dispatch(setCurrentItem(hydratedItems[0]));
            dispatch(setCurrentItemIndex(0));
            dispatch(
              setAnnotationType(
                autoType || hydratedItems[0].annotationType || "",
              ),
            );
          }
          setBoundingBoxesLocal(hydratedBoxes);
          setPolygonsLocal(hydratedPolygons);
          hasInitialized.current = true;
          return;
        }

        // --- Normal mode: load from localStorage ---
        const savedBoxes = loadFromStorage(STORAGE_KEYS.boxes, []);
        const savedPolygons = loadFromStorage(STORAGE_KEYS.polygons, []);
        const savedAnnotations = loadFromStorage(STORAGE_KEYS.annotations, []);
        const savedLabeledItems = loadFromStorage(
          STORAGE_KEYS.labeledItems,
          [],
        );

        const itemsWithSaved = items.map((item) => {
          const saved = savedLabeledItems.find((s) => s.id === item.id);
          const hasSavedBoxes = savedBoxes.some((box) => box.itemId === item.id);
          const hasSavedPolygons = savedPolygons.some(
            (polygon) => polygon.itemId === item.id,
          );
          return {
            ...item,
            annotationType:
              saved?.annotationType ||
              (hasSavedPolygons
                ? "polygon"
                : hasSavedBoxes
                  ? "bounding_box"
                  : ""),
            selectedLabels: saved?.selectedLabels || [],
          };
        });

        dispatch(setDataItems(itemsWithSaved));
        dispatch(setLabelSchema(schemasWithLabels));
        if (itemsWithSaved.length > 0) {
          dispatch(setCurrentItem(itemsWithSaved[0]));
          dispatch(setCurrentItemIndex(0));
          dispatch(
            setAnnotationType(
              autoType || itemsWithSaved[0].annotationType || "",
            ),
          );
        }
        setBoundingBoxesLocal(savedBoxes);
        setPolygonsLocal(savedPolygons);
        if (savedAnnotations.length > 0)
          dispatch(setAnnotations(savedAnnotations));
        hasInitialized.current = true;
      } catch (err) {
        setApiError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load annotation data",
        );
      }
    };

    loadData();
    // Intentional dependency scope: avoid rehydrating from API/storage on every derived change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fileItems,
    filesLoading,
    myAnnotations,
    myAnnotationsLoading,
    projectDetail.loading,
    projectDetail.project,
    projectId,
    readOnly,
    resolvedDatasetId,
  ]);

  // Lưu annotations vào localStorage (chỉ sau khi init xong)
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized.current) return;
    if (annotations.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.annotations);
    } else {
      saveToStorage(STORAGE_KEYS.annotations, annotations);
    }
  }, [annotations]); // eslint-disable-line

  // Lưu item đã gán nhãn vào localStorage; xóa item khi không còn nhãn nào
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized.current) return;
    const labeled = dataItems
      .map((item) => {
        const hasBoxes = boundingBoxes.some((box) => box.itemId === item.id);
        const hasPolygons = polygons.some(
          (polygon) => polygon.itemId === item.id,
        );
        const resolvedType =
          item.annotationType ||
          (hasPolygons
            ? "polygon"
            : hasBoxes
              ? "bounding_box"
              : "");
        return {
          id: item.id,
          annotationType: resolvedType,
          selectedLabels: item.selectedLabels || [],
          hasData:
            Boolean(resolvedType) ||
            (item.selectedLabels?.length || 0) > 0 ||
            hasBoxes ||
            hasPolygons,
        };
      })
      .filter((item) => item.hasData)
      .map(({ id, annotationType, selectedLabels }) => ({
        id,
        annotationType,
        selectedLabels,
      }));
    if (labeled.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.labeledItems);
    } else {
      saveToStorage(STORAGE_KEYS.labeledItems, labeled);
    }
  }, [boundingBoxes, polygons, dataItems]); // eslint-disable-line

  // Sync annotationType + selectedLabels khi chuyển ảnh
  useEffect(() => {
    if (dataItems.length === 0) return;
    const targetItem = dataItems[currentItemIndex] || dataItems[0];
    const nextItemId = targetItem?.id ?? null;
    const prevItemId = syncedItemIdRef.current;
    const itemChanged =
      String(prevItemId ?? "") !== String(nextItemId ?? "");
    if (itemChanged) {
      setSelectedBoxIdLocal(null);
      setSelectedPolygonIdLocal(null);
      syncedItemIdRef.current = nextItemId;
    }

    // Type cố định từ schema (nếu có), fallback về item đã lưu
    const schemaType = labelSchema[0]?.type || "";
    const hasBoxesInItem = boundingBoxes.some((box) => box.itemId === targetItem.id);
    const hasPolygonsInItem = polygons.some(
      (polygon) => polygon.itemId === targetItem.id,
    );
    const inferredType =
      targetItem.selectedLabels?.length > 0
        ? "classification"
        : hasPolygonsInItem
          ? "polygon"
        : hasBoxesInItem
          ? "bounding_box"
          : "";
    const typeToSet = targetItem.annotationType || inferredType || schemaType;
    dispatch(setCurrentItem(targetItem));
    dispatch(setAnnotationType(typeToSet));
    dispatch(clearSelectedLabels());
    if (
      typeToSet === "classification" &&
      targetItem.selectedLabels?.length > 0
    ) {
      targetItem.selectedLabels.forEach((label) =>
        dispatch(addSelectedLabel(label)),
      );
    }
  }, [boundingBoxes, polygons, currentItemIndex, dataItems]); // eslint-disable-line

  // --- Handlers ---
  const handleAnnotationTypeChange = (type) => {
    dispatch(setAnnotationType(type));
    dispatch(clearSelectedLabels());
    setSelectedBoxIdLocal(null);
    setSelectedPolygonIdLocal(null);
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, annotationType: type, selectedLabels: [] }
              : item,
          ),
        ),
      );
    }
  };

  const handleLabelSelect = (schemaId, labelId) => {
    const schema = labelSchema.find((s) => s.id === schemaId);
    if (!schema) return;
    let newSelected;

    // Classification mode: force single selection.
    if (annotationType === "classification") {
      dispatch(clearSelectedLabels());
      dispatch(addSelectedLabel({ schemaId, labelId }));
      newSelected = [{ schemaId, labelId }];
    } else {
      const exists = selectedLabels.find((i) => i.labelId === labelId);
      if (exists) {
        dispatch(removeSelectedLabel(labelId));
        newSelected = selectedLabels.filter((i) => i.labelId !== labelId);
      } else {
        dispatch(addSelectedLabel({ schemaId, labelId }));
        newSelected = [...selectedLabels, { schemaId, labelId }];
      }
    }
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, selectedLabels: newSelected }
              : item,
          ),
        ),
      );
    }
  };

  const handleBoundingBoxDelete = (boxId) => {
    updateBoundingBoxes(
      boundingBoxes.filter((b) => String(b.id) !== String(boxId)),
    );
  };

  const handlePolygonDelete = (polygonId) => {
    updatePolygons(
      polygons.filter((polygon) => String(polygon.id) !== String(polygonId)),
    );
  };

  const handleBoxLabelAssign = (boxId, labelId) => {
    const allLabels = labelSchema.flatMap((s) => s.labels);
    const label = allLabels.find((l) => String(l.id) === String(labelId));
    setActiveBoxLabelId(label?.id ?? null);

    const targetBoxId =
      boxId ??
      resolveLatestShapeIdForItem(boundingBoxes, currentItem?.id);
    if (targetBoxId === null || targetBoxId === undefined) return;
    setSelectedBoxIdLocal(targetBoxId);

    updateBoundingBoxes(
      boundingBoxes.map((b) =>
        String(b.id) === String(targetBoxId)
          ? {
              ...b,
              labelId: label?.id ?? labelId,
              name: label?.name || b.name,
            }
          : b,
      ),
    );
  };

  const handlePolygonLabelAssign = (polygonId, labelId) => {
    const allLabels = labelSchema.flatMap((schema) => schema.labels);
    const label = allLabels.find((item) => String(item.id) === String(labelId));
    setActivePolygonLabelId(label?.id ?? null);

    const targetPolygonId =
      polygonId ??
      resolveLatestShapeIdForItem(polygons, currentItem?.id);
    if (targetPolygonId === null || targetPolygonId === undefined) return;
    setSelectedPolygonIdLocal(targetPolygonId);

    updatePolygons(
      polygons.map((polygon) =>
        String(polygon.id) === String(targetPolygonId)
          ? {
              ...polygon,
              labelId: label?.id ?? labelId,
              name: label?.name || polygon.name,
            }
          : polygon,
      ),
    );
  };

  const handleClearSelection = () => {
    dispatch(clearSelectedLabels());
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id ? { ...item, selectedLabels: [] } : item,
          ),
        ),
      );
    }
  };

  const saveCurrentItemState = () => {
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, annotationType, selectedLabels }
              : item,
          ),
        ),
      );
    }
  };

  const handlePreviousItem = () => {
    saveCurrentItemState();
    dispatch(previousItem());
  };

  const handleNextItem = () => {
    saveCurrentItemState();
    dispatch(nextItem());
  };

  const handleSubmitAnnotation = async () => {
    if (readOnly || submitting) return;

    const resolvedProjectId = projectId || projectDetail.project?.id;
    if (!resolvedProjectId) {
      alert("Missing project information. Please go back and open task again.");
      return;
    }

    const normalizedItems = dataItems.map((item) => {
      const isCurrentItem = toIdKey(item.id) === toIdKey(currentItem?.id);
      const mergedItem = isCurrentItem
        ? { ...item, annotationType, selectedLabels }
        : item;
      const resolvedType = resolveItemAnnotationType(
        mergedItem,
        boundingBoxes,
        polygons,
      );

      return resolvedType
        ? { ...mergedItem, annotationType: resolvedType }
        : mergedItem;
    });

    const unlabeledItems = normalizedItems
      .map((item) => ({
        item,
        ...collectUnlabeledShapeStats(item, boundingBoxes, polygons),
      }))
      .filter((entry) => entry.hasUnlabeledShapes);

    if (unlabeledItems.length > 0) {
      const previewItems = unlabeledItems.slice(0, 5);
      const detailLines = previewItems.map(
        ({ item, unlabeledBoxes, unlabeledPolygons }) => {
          const parts = [];
          if (unlabeledBoxes > 0) {
            parts.push(
              `${unlabeledBoxes} unlabeled box${unlabeledBoxes > 1 ? "es" : ""}`,
            );
          }
          if (unlabeledPolygons > 0) {
            parts.push(
              `${unlabeledPolygons} unlabeled polygon${
                unlabeledPolygons > 1 ? "s" : ""
              }`,
            );
          }

          return `- ${item.filename || `item-${item.id}`}: ${parts.join(", ")}`;
        },
      );
      const remainingCount = unlabeledItems.length - previewItems.length;
      const remainingText =
        remainingCount > 0
          ? `\n- and ${remainingCount} more item${
              remainingCount > 1 ? "s" : ""
            }`
          : "";

      alert(
        `Some annotations do not have labels.\nAssign labels before submitting.\n\n${detailLines.join(
          "\n",
        )}${remainingText}`,
      );
      return;
    }

    try {
      setSubmitting(true);
      dispatch(setDataItems(normalizedItems));

      await Promise.all(
        normalizedItems.map((item) => {
          const elapsedSeconds = Math.max(
            1,
            Math.floor((Date.now() - taskStartedAtRef.current) / 1000),
          );
          const resultData = buildItemResultData(
            item,
            boundingBoxes,
            polygons,
            labelSchema,
          );

          return new Promise((resolve, reject) => {
            dispatch(
              saveAnnotationRequest({
                projectId: resolvedProjectId,
                dataItemId: item.id,
                resultData,
                timeSpentSeconds: elapsedSeconds,
                onSuccess: () => resolve(),
                onFailure: (errorMessage) =>
                  reject(new Error(errorMessage || "Failed to save annotation")),
              }),
            );
          });
        }),
      );

      await new Promise((resolve, reject) => {
        dispatch(
          updateTaskStatusRequest({
            taskId,
            status: "SUBMITTED",
            dueDate: projectEndDate,
            onSuccess: () => resolve(),
            onFailure: (errorMessage) =>
              reject(new Error(errorMessage || "Failed to submit task")),
          }),
        );
      });

      localStorage.removeItem(STORAGE_KEYS.boxes);
      localStorage.removeItem(STORAGE_KEYS.polygons);
      localStorage.removeItem(STORAGE_KEYS.annotations);
      localStorage.removeItem(STORAGE_KEYS.labeledItems);
      localStorage.removeItem(`snaplabel_progress_${taskId}`);
      clearTaskStartedAt(taskId);

      navigate("/annotator/tasks", { replace: true });
    } catch (error) {
      alert(
        error.response?.data?.message ||
          error.message ||
          "Failed to submit task",
      );
    } finally {
      setSubmitting(false);
    }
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
    labelSchema
      .flatMap((schema) => schema.labels || [])
      .find((label) => String(label.id) === String(activeBoxLabelId)) || null;
  const activePolygonLabel =
    labelSchema
      .flatMap((schema) => schema.labels || [])
      .find((label) => String(label.id) === String(activePolygonLabelId)) ||
    null;
  const isTypeLocked =
    currentItemBoxes.length > 0 ||
    currentItemPolygons.length > 0 ||
    selectedLabels.length > 0;
  const annotatedCount = new Set([
    ...annotations.map((a) => a.itemId),
    ...dataItems
      .filter((item) => hasItemAnnotation(item, boundingBoxes, polygons))
      .map((item) => item.id),
  ]).size;

  const isInitialLoading = !hasInitialized.current && !apiError;

  if (isInitialLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-gray-600">Loading annotation data...</p>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-rose-500 text-lg font-medium">
            Failed to load data
          </p>
          <p className="text-gray-500 mt-2">{apiError}</p>
        </div>
      </div>
    );
  }

  if (
    readOnly &&
    hasInitialized.current &&
    !currentItem
  ) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col">
        <AnnotationPageHeader
          taskId={taskId}
          annotatedCount={0}
          totalCount={0}
          progress={0}
          readOnly
          backTarget={backTarget}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-700 text-lg font-medium">
              No annotations found for this task view
            </p>
            <p className="text-slate-500 mt-2">
              Please check another task in {backTarget === "history" ? "history" : "task list"}.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col">
        <AnnotationPageHeader
          taskId={taskId}
          annotatedCount={0}
          totalCount={0}
          progress={0}
          readOnly={readOnly}
          backTarget={backTarget}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-700 text-lg font-medium">
              No data items available for this task
            </p>
            <p className="text-slate-500 mt-2">
              Please go back to task list and try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      <AnnotationPageHeader
        taskId={taskId}
        annotatedCount={annotatedCount}
        totalCount={dataItems.length}
        progress={progress}
        readOnly={readOnly}
        backTarget={backTarget}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Main area */}
        <div className="flex-1 flex flex-col bg-white">
          <ImageNavBar
            filename={currentItem.filename}
            currentIndex={currentItemIndex}
            totalCount={dataItems.length}
            onPrevious={handlePreviousItem}
            onNext={handleNextItem}
          />

          <ImageContainer
            item={currentItem}
            imgRef={imgRef}
            annotationType={annotationType}
            imgSize={imgSize}
            onImgLoad={() => {
              if (imgRef.current) {
                setImgSize({
                  width: imgRef.current.offsetWidth,
                  height: imgRef.current.offsetHeight,
                });
              }
            }}
            boundingBoxes={boundingBoxes}
            polygons={polygons}
            selectedBoxId={selectedBoxId}
            selectedPolygonId={selectedPolygonId}
            labelSchema={labelSchema}
            onBoxesChange={updateBoundingBoxes}
            onPolygonsChange={updatePolygons}
            onBoxSelect={setSelectedBoxIdLocal}
            onPolygonSelect={setSelectedPolygonIdLocal}
            readOnly={readOnly}
            defaultBoxLabelId={activeBoxLabel?.id ?? null}
            defaultBoxLabelName={activeBoxLabel?.name || ""}
            defaultPolygonLabelId={activePolygonLabel?.id ?? null}
            defaultPolygonLabelName={activePolygonLabel?.name || ""}
          />

          <AnnotationActionBar
            currentIndex={currentItemIndex}
            totalCount={dataItems.length}
            annotationType={annotationType}
            onClear={handleClearSelection}
            onSubmit={handleSubmitAnnotation}
            readOnly={readOnly}
            submitting={submitting}
          />
        </div>

        {/* Sidebar */}
        <AnnotationSidebar
          annotationType={annotationType}
          isTypeLocked={isTypeLocked}
          schemaAnnotationType={labelSchema[0]?.type || ""}
          labelSchema={labelSchema}
          selectedLabels={selectedLabels}
          currentItem={currentItem}
          boundingBoxes={boundingBoxes}
          polygons={polygons}
          selectedBoxId={selectedBoxId}
          selectedPolygonId={selectedPolygonId}
          onTypeChange={handleAnnotationTypeChange}
          onLabelSelect={handleLabelSelect}
          onBoxSelect={setSelectedBoxIdLocal}
          onPolygonSelect={setSelectedPolygonIdLocal}
          onDeleteBox={handleBoundingBoxDelete}
          onDeletePolygon={handlePolygonDelete}
          onBoxesChange={updateBoundingBoxes}
          onPolygonsChange={updatePolygons}
          onBoxLabelAssign={handleBoxLabelAssign}
          onPolygonLabelAssign={handlePolygonLabelAssign}
          activeBoxLabelId={activeBoxLabel?.id ?? null}
          activePolygonLabelId={activePolygonLabel?.id ?? null}
          readOnly={readOnly}
        />
      </div>
    </div>
  );
};

export default UnifiedAnnotationPage;
