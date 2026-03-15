import {
  saveAnnotationRequest,
  submitTaskRequest,
} from "../feature/annotator/annotatorSlice";
import {
  buildItemResultData,
  collectUnlabeledShapeStats,
  resolveItemAnnotationType,
  resolveLatestShapeIdForItem,
  toIdKey,
} from "../util/unifiedAnnotation/annotationResultUtils";
import {
  applyOptionalSetter,
  shiftCanvasItemIndex,
  updateCanvasItemById,
} from "../helper/canvasStateHelper";
import {
  clearTaskAnnotationStorage,
  clearTaskStartedAt,
} from "../util/unifiedAnnotation/storageUtils";

export const useUnifiedAnnotationHandlers = ({
  dispatch,
  navigate,
  readOnly,
  submitting,
  setSubmitting,
  projectId,
  projectDetail,
  taskId,
  dataItems,
  setCurrentItemIndex,
  setDataItems,
  currentItem,
  annotationType,
  setAnnotationType,
  selectedLabels,
  setSelectedLabels,
  labelSchema,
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
}) => {
  const handleAnnotationTypeChange = (type) => {
    if (readOnly) return;
    setAnnotationType(type);
    setSelectedLabels([]);
    setSelectedBoxIdLocal(null);
    setSelectedPolygonIdLocal(null);
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        annotationType: type,
        selectedLabels: [],
      });
    }
  };

  const handleLabelSelect = (schemaId, labelId) => {
    if (readOnly) return;
    const schema = labelSchema.find((s) => s.id === schemaId);
    if (!schema) return;
    let newSelected;

    // Classification mode: force single selection.
    if (annotationType === "classification") {
      newSelected = [{ schemaId, labelId }];
    } else {
      const exists = selectedLabels.find((item) => item.labelId === labelId);
      if (exists) {
        newSelected = selectedLabels.filter((item) => item.labelId !== labelId);
      } else {
        newSelected = [...selectedLabels, { schemaId, labelId }];
      }
    }
    setSelectedLabels(newSelected);
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        selectedLabels: newSelected,
      });
    }
  };

  const handleBoundingBoxDelete = (boxId) => {
    if (readOnly) return;
    updateBoundingBoxes(
      boundingBoxes.filter((box) => String(box.id) !== String(boxId)),
    );
  };

  const handlePolygonDelete = (polygonId) => {
    if (readOnly) return;
    updatePolygons(
      polygons.filter((polygon) => String(polygon.id) !== String(polygonId)),
    );
  };

  const handleBoxLabelAssign = (boxId, labelId) => {
    if (readOnly) return;
    const allLabels = labelSchema.flatMap((schema) => schema.labels);
    const label = allLabels.find((item) => String(item.id) === String(labelId));
    setActiveBoxLabelId(label?.id ?? null);

    const targetBoxId =
      boxId ??
      resolveLatestShapeIdForItem(boundingBoxes, currentItem?.id);
    if (targetBoxId === null || targetBoxId === undefined) return;
    setSelectedBoxIdLocal(targetBoxId);

    updateBoundingBoxes(
      boundingBoxes.map((box) =>
        String(box.id) === String(targetBoxId)
          ? {
              ...box,
              labelId: label?.id ?? labelId,
              name: label?.name || box.name,
            }
          : box,
      ),
    );
  };

  const handlePolygonLabelAssign = (polygonId, labelId) => {
    if (readOnly) return;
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
    if (readOnly) return;
    setSelectedLabels([]);
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        selectedLabels: [],
      });
    }
  };

  const saveCurrentItemState = () => {
    if (readOnly) return;
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        annotationType,
        selectedLabels,
      });
    }
  };

  const handlePreviousItem = () => {
    saveCurrentItemState();
    shiftCanvasItemIndex(setCurrentItemIndex, -1, (dataItems || []).length);
  };

  const handleNextItem = () => {
    saveCurrentItemState();
    shiftCanvasItemIndex(setCurrentItemIndex, 1, (dataItems || []).length);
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
      applyOptionalSetter(setDataItems, normalizedItems);

      await Promise.all(
        normalizedItems.map((item) => {
          const startedAt = Number(taskStartedAtRef.current) || Date.now();
          const elapsedSeconds = Math.max(
            1,
            Math.floor((Date.now() - startedAt) / 1000),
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
                annotatorTaskId: taskId,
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
          submitTaskRequest({
            taskId,
            onSuccess: () => resolve(),
            onFailure: (errorMessage) =>
              reject(new Error(errorMessage || "Failed to submit task")),
          }),
        );
      });

      clearTaskAnnotationStorage(STORAGE_KEYS, PROGRESS_STORAGE_KEY);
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

  return {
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
  };
};
