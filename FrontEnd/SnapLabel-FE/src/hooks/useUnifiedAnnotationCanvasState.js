import { useEffect, useState } from "react";
import {
  clearMyAnnotations,
  fetchMyAnnotationsRequest,
} from "../feature/annotator/annotatorSlice";
import {
  clearDatasetFiles,
  fetchDatasetFilesRequest,
  fetchProjectDetailRequest,
} from "../feature/project/projectSlice";
import {
  buildSchemasWithLabels,
  buildUnifiedItems,
  hydrateEditableItems,
  hydrateReadOnlyData,
  scopeMyAnnotationsByDataset,
} from "../util/unifiedAnnotation/hydrationUtils";
import {
  countAnnotatedItems,
  persistAnnotationsSnapshot,
  persistLabeledItemsSnapshot,
  persistShapeCollection,
  persistTaskProgressSnapshot,
} from "../util/unifiedAnnotation/persistenceUtils";
import { loadFromStorage } from "../util/unifiedAnnotation/storageUtils";

/*
Đây là state engine chính cho trang UnifiedAnnotation.
Flow:
1) Gọi API cần thiết (project/detail/files hoặc my-annotations).
2) Hydrate state canvas từ API + snapshot local.
3) Đồng bộ snapshot local liên tục khi user chỉnh sửa.
4) Trả về shape state + hàm cập nhật cho UI/canvas.
*/
export const useUnifiedAnnotationCanvasState = ({
  dispatch,
  taskId,
  readOnly,
  isReworkMode = false,
  reworkAnnotations = [],
  reworkAnnotationsLoading = false,
  projectId,
  resolvedDatasetId,
  projectDetail,
  fileItems,
  filesLoading,
  myAnnotations,
  myAnnotationsLoading,
  dataItems,
  currentItemIndex,
  labelSchema,
  annotations,
  setAnnotations,
  setAnnotationType,
  setSelectedLabels,
  STORAGE_KEYS,
  PROGRESS_STORAGE_KEY,
  hasInitialized,
  setHasInitialized,
  requestedDatasetFilesIdRef,
  hasSeenMyAnnotationsLoadingRef,
  syncedItemIdRef,
  setApiError,
  onHydrated,
}) => {
  const [boundingBoxes, setBoundingBoxesLocal] = useState([]);
  const [polygons, setPolygonsLocal] = useState([]);
  const [selectedBoxId, setSelectedBoxIdLocal] = useState(null);
  const [selectedPolygonId, setSelectedPolygonIdLocal] = useState(null);
  const [activeBoxLabelId, setActiveBoxLabelId] = useState(null);
  const [activePolygonLabelId, setActivePolygonLabelId] = useState(null);

  // Số item đã được annotate, dùng cho header và snapshot progress.
  const annotatedCount = countAnnotatedItems({
    annotations,
    dataItems,
    boundingBoxes,
    polygons,
  });

  const progress =
    dataItems.length === 0
      ? 0
      : Math.round((annotatedCount / dataItems.length) * 100);

  // Lưu progress liên tục để refresh trang không mất tỉ lệ hoàn thành.
  useEffect(() => {
    if (readOnly) return;
    persistTaskProgressSnapshot({
      readOnly,
      progressStorageKey: PROGRESS_STORAGE_KEY,
      annotations,
      dataItems,
      boundingBoxes,
      polygons,
    });
  }, [annotations, dataItems, boundingBoxes, polygons, PROGRESS_STORAGE_KEY]); // eslint-disable-line

  // Cập nhật danh sách box trên canvas và lưu snapshot local theo task.
  const updateBoundingBoxes = (newBoxes) => {
    if (readOnly) return;
    setBoundingBoxesLocal(newBoxes);
    // Lưu snapshot boxes theo task trong localStorage.
    persistShapeCollection({
      readOnly,
      storageKey: STORAGE_KEYS.boxes,
      items: newBoxes,
    });
  };

  // Cập nhật danh sách polygon trên canvas và lưu snapshot local theo task.
  const updatePolygons = (newPolygons) => {
    if (readOnly) return;
    setPolygonsLocal(newPolygons);
    // Lưu snapshot polygons theo task trong localStorage.
    persistShapeCollection({
      readOnly,
      storageKey: STORAGE_KEYS.polygons,
      items: newPolygons,
    });
  };

  // Fetch ban đầu: project detail và annotation read-only (nếu có).
  useEffect(() => {
    if (projectId) {
      dispatch(
        fetchProjectDetailRequest({
          projectId,
          minimal: readOnly,
        }),
      );
    }

    if (readOnly) {
      dispatch(
        fetchMyAnnotationsRequest({
          taskId,
          pageSize: 200,
        }),
      );
    }

    return () => {
      dispatch(clearDatasetFiles());
      dispatch(clearMyAnnotations());
    };
  }, [dispatch, projectId, readOnly, taskId]);

  // Chỉ mode editable thường mới cần fetch file dataset, và chỉ fetch 1 lần cho mỗi datasetId.
  useEffect(() => {
    if (readOnly) return;
    if (isReworkMode) return;
    if (!projectId) return;
    if (projectDetail.loading) return;
    if (filesLoading) return;
    const datasetId = resolvedDatasetId;
    if (!datasetId) return;

    if (String(requestedDatasetFilesIdRef.current) === String(datasetId)) return;
    requestedDatasetFilesIdRef.current = String(datasetId);
    dispatch(fetchDatasetFilesRequest({ datasetId }));
  }, [
    dispatch,
    filesLoading,
    isReworkMode,
    projectDetail.loading,
    projectId,
    readOnly,
    resolvedDatasetId,
    requestedDatasetFilesIdRef,
  ]);

  // Cổng vào hydrate 1 lần.
  // Chờ đủ dữ liệu API rồi mới dựng item/schema state chuẩn cho trang.
  useEffect(() => {
    if (dataItems.length > 0) return;
    if (!projectId) return;
    if (projectDetail.loading) return;
    if (!projectDetail.project) return;

    if (readOnly) {
      if (myAnnotationsLoading) return;
      if (!hasSeenMyAnnotationsLoadingRef.current && myAnnotations.length === 0) {
        return;
      }
    } else if (isReworkMode) {
      if (reworkAnnotationsLoading) return;
    } else if (fileItems.length === 0) {
      return;
    }

    // Hàm hydrate dữ liệu ban đầu cho canvas theo từng mode: read-only, rework, editable.
    const loadData = async () => {
      setApiError(null);
      try {
        const scopedReworkAnnotations = Array.isArray(reworkAnnotations)
          ? reworkAnnotations
          : [];
        const scopedMyAnnotations = readOnly
          ? myAnnotations
          : scopeMyAnnotationsByDataset({
              readOnly,
              resolvedDatasetId,
              fileItems,
              myAnnotations,
            });
        const items = buildUnifiedItems({
          readOnly,
          scopedMyAnnotations,
          fileItems,
          isReworkMode: !readOnly && isReworkMode,
          reworkAnnotations: scopedReworkAnnotations,
        });
        const schemasWithLabels = buildSchemasWithLabels(projectDetail);

        if (readOnly && projectId) {
          // Read-only: dùng 100% dữ liệu API, không cho local editable ghi đè.
          const { hydratedItems, hydratedBoxes, hydratedPolygons } =
            hydrateReadOnlyData({
              items,
              apiAnnotations: scopedMyAnnotations,
              schemasWithLabels,
            });

          if (typeof onHydrated === "function") {
            onHydrated({
              items: hydratedItems,
              schemas: schemasWithLabels,
              currentItemIndex: 0,
            });
          }
          setBoundingBoxesLocal(hydratedBoxes);
          setPolygonsLocal(hydratedPolygons);
          setHasInitialized(true);
          return;
        }

        if (!readOnly && isReworkMode) {
          // Rework: lấy nền từ annotation reject của API, sau đó cho local WIP ghi đè nếu có.
          const {
            hydratedItems: apiHydratedItems,
            hydratedBoxes: apiHydratedBoxes,
            hydratedPolygons: apiHydratedPolygons,
          } = hydrateReadOnlyData({
            items,
            apiAnnotations: scopedReworkAnnotations,
            schemasWithLabels,
          });

          const savedBoxes = loadFromStorage(STORAGE_KEYS.boxes, []);
          const savedPolygons = loadFromStorage(STORAGE_KEYS.polygons, []);
          const savedAnnotations = loadFromStorage(STORAGE_KEYS.annotations, []);
          const savedLabeledItems = loadFromStorage(
            STORAGE_KEYS.labeledItems,
            [],
          );

          const effectiveBoxes =
            savedBoxes.length > 0 ? savedBoxes : apiHydratedBoxes;
          const effectivePolygons =
            savedPolygons.length > 0 ? savedPolygons : apiHydratedPolygons;
          const itemsWithSaved = hydrateEditableItems({
            items: apiHydratedItems,
            savedBoxes: effectiveBoxes,
            savedPolygons: effectivePolygons,
            savedLabeledItems,
          });

          if (typeof onHydrated === "function") {
            onHydrated({
              items: itemsWithSaved,
              schemas: schemasWithLabels,
              currentItemIndex: 0,
            });
          }
          setBoundingBoxesLocal(effectiveBoxes);
          setPolygonsLocal(effectivePolygons);
          if (savedAnnotations.length > 0) {
            setAnnotations(savedAnnotations);
          }
          setHasInitialized(true);
          return;
        }

        // Editable thường: hydrate từ file list, sau đó trộn snapshot local nếu có.
        const savedBoxes = loadFromStorage(STORAGE_KEYS.boxes, []);
        const savedPolygons = loadFromStorage(STORAGE_KEYS.polygons, []);
        const savedAnnotations = loadFromStorage(STORAGE_KEYS.annotations, []);
        const savedLabeledItems = loadFromStorage(
          STORAGE_KEYS.labeledItems,
          [],
        );
        const itemsWithSaved = hydrateEditableItems({
          items,
          savedBoxes,
          savedPolygons,
          savedLabeledItems,
        });

        if (typeof onHydrated === "function") {
          onHydrated({
            items: itemsWithSaved,
            schemas: schemasWithLabels,
            currentItemIndex: 0,
          });
        }
        setBoundingBoxesLocal(savedBoxes);
        setPolygonsLocal(savedPolygons);
        if (savedAnnotations.length > 0) {
          setAnnotations(savedAnnotations);
        }
        setHasInitialized(true);
      } catch (err) {
        setApiError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load annotation data",
        );
      }
    };

    loadData();
    // Chủ đích giới hạn dependency để tránh rehydrate lại từ API/storage mỗi lần state phụ thay đổi.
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
    isReworkMode,
    reworkAnnotations,
    reworkAnnotationsLoading,
    resolvedDatasetId,
    onHydrated,
  ]);

  // Lưu snapshot annotations tổng quát (nếu feature có sử dụng mảng này).
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized) return;
    persistAnnotationsSnapshot({
      readOnly,
      storageKey: STORAGE_KEYS.annotations,
      annotations,
    });
  }, [annotations]); // eslint-disable-line

  // Lưu annotationType + selectedLabels theo từng item, suy ra từ shape hiện tại.
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized) return;
    persistLabeledItemsSnapshot({
      readOnly,
      storageKey: STORAGE_KEYS.labeledItems,
      dataItems,
      boundingBoxes,
      polygons,
    });
  }, [boundingBoxes, polygons, dataItems]); // eslint-disable-line

  // Đồng bộ UI state khi đổi item:
  // - reset selected shape ids
  // - suy ra annotationType nếu item chưa có
  // - nạp selectedLabels cho classification
  useEffect(() => {
    if (readOnly) return;
    if (dataItems.length === 0) return;
    const targetItem = dataItems[currentItemIndex] || dataItems[0];
    const nextItemId = targetItem?.id ?? null;
    const prevItemId = syncedItemIdRef.current;
    const itemChanged = String(prevItemId ?? "") !== String(nextItemId ?? "");

    if (itemChanged) {
      setSelectedBoxIdLocal(null);
      setSelectedPolygonIdLocal(null);
      syncedItemIdRef.current = nextItemId;
    }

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

    setAnnotationType(typeToSet);
    setSelectedLabels(
      typeToSet === "classification" && targetItem.selectedLabels?.length > 0
        ? targetItem.selectedLabels
        : [],
    );
  }, [boundingBoxes, polygons, currentItemIndex, dataItems]); // eslint-disable-line

  return {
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
  };
};
