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
Day la state engine chinh cho trang UnifiedAnnotation.
Flow:
1) Goi API can thiet (project/detail/files hoac my-annotations).
2) Hydrate state canvas tu API + snapshot local.
3) Dong bo snapshot local lien tuc khi user chinh sua.
4) Tra ve shape state + ham cap nhat cho UI/canvas.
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

  // So item da duoc annotate, dung cho header va snapshot progress.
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

  // Luu progress lien tuc de refresh trang khong mat ti le hoan thanh.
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
    // Luu snapshot boxes theo task trong localStorage.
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
    // Luu snapshot polygons theo task trong localStorage.
    persistShapeCollection({
      readOnly,
      storageKey: STORAGE_KEYS.polygons,
      items: newPolygons,
    });
  };

  // Fetch ban dau: project detail va annotation read-only (neu co).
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

  // Chi mode editable thuong moi can fetch files dataset, va chi fetch 1 lan/1 datasetId.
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

  // Cong vao hydrate 1 lan.
  // Cho den khi du data API roi moi dung item/schema state chuan cho trang.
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

    // Hàm hydrate dữ liệu ban đầu cho canvas tùy theo mode read-only/rework/editable.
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
          // Read-only: dung 100% du lieu API, khong de local editable ghi de.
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
          // Rework: lay nen tu annotation reject cua API, sau do de local WIP ghi de neu co.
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

        // Editable thuong: hydrate tu file list, sau do tron snapshot local neu co.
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
    isReworkMode,
    reworkAnnotations,
    reworkAnnotationsLoading,
    resolvedDatasetId,
    onHydrated,
  ]);

  // Luu snapshot annotations tong quat (neu feature co su dung mang nay).
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized) return;
    persistAnnotationsSnapshot({
      readOnly,
      storageKey: STORAGE_KEYS.annotations,
      annotations,
    });
  }, [annotations]); // eslint-disable-line

  // Luu annotationType + selectedLabels theo tung item, suy ra tu shape hien tai.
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

  // Dong bo UI state khi doi item:
  // - reset selected shape ids
  // - suy ra annotationType neu item chua co
  // - nap selectedLabels cho classification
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
