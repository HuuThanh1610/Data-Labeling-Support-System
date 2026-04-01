import {
  saveAnnotationRequest,
  submitTaskRequest,
} from "../feature/annotator/annotatorSlice";
import { createLabelWhileAnnotating } from "../feature/annotator/annotatorAPI";
import {
  buildItemResultData,
  collectUnlabeledShapeStats,
  hasItemAnnotation,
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

const DEFAULT_AUTO_SHAPE_NAME_PATTERN = /^(box|polygon)\s+\d+$/i;
// Chuẩn hóa tên label từ input hoặc dữ liệu shape.
const normalizeLabelName = (value) => String(value || "").trim();
// Chuẩn hóa key label để so khớp không phân biệt hoa thường.
const normalizeLabelKey = (value) => normalizeLabelName(value).toLowerCase();
// Kiểm tra hai mảng có khác tham chiếu/phần tử để quyết định có cần cập nhật state hay không.
const hasIdentityDiff = (prev = [], next = []) =>
  prev.length !== next.length ||
  prev.some((item, index) => item !== next[index]);

// Hook gom các thao tác người dùng trên màn Unified Annotation.
export const useUnifiedAnnotationHandlers = ({
  dispatch,
  navigate,
  readOnly,
  isReworkMode = false,
  backTarget = "tasks",
  submitting,
  setSubmitting,
  projectId,
  projectDetail,
  taskId,
  dataItems,
  setCurrentItemIndex,
  setDataItems,
  setLabelSchema,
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
  // Đổi loại annotation của item hiện tại và reset các lựa chọn liên quan.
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

  // Chọn/bỏ chọn label cho item hiện tại (classification chỉ cho phép 1 label).
  const handleLabelSelect = (schemaId, labelId) => {
    if (readOnly) return;
    const schema = labelSchema.find((s) => s.id === schemaId);
    if (!schema) return;
    let newSelected;

    // Chế độ classification chỉ cho phép chọn một label.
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

  // Xóa một bounding box theo id.
  const handleBoundingBoxDelete = (boxId) => {
    if (readOnly) return;
    updateBoundingBoxes(
      boundingBoxes.filter((box) => String(box.id) !== String(boxId)),
    );
  };

  // Xóa một polygon theo id.
  const handlePolygonDelete = (polygonId) => {
    if (readOnly) return;
    updatePolygons(
      polygons.filter((polygon) => String(polygon.id) !== String(polygonId)),
    );
  };

  // Gán label cho box được chọn hoặc box mới nhất của item hiện tại.
  const handleBoxLabelAssign = (boxId, labelId) => {
    if (readOnly) return;
    const allLabels = labelSchema.flatMap((schema) => schema.labels);
    const label = allLabels.find((item) => String(item.id) === String(labelId));
    setActiveBoxLabelId(label?.id ?? null);

    const targetBoxId =
      boxId ?? resolveLatestShapeIdForItem(boundingBoxes, currentItem?.id);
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

  // Gán label cho polygon được chọn hoặc polygon mới nhất của item hiện tại.
  const handlePolygonLabelAssign = (polygonId, labelId) => {
    if (readOnly) return;
    const allLabels = labelSchema.flatMap((schema) => schema.labels);
    const label = allLabels.find((item) => String(item.id) === String(labelId));
    setActivePolygonLabelId(label?.id ?? null);

    const targetPolygonId =
      polygonId ?? resolveLatestShapeIdForItem(polygons, currentItem?.id);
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

  // Xóa toàn bộ label đang chọn của item hiện tại.
  const handleClearSelection = () => {
    if (readOnly) return;
    setSelectedLabels([]);
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        selectedLabels: [],
      });
    }
  };

  // Lưu annotationType + selectedLabels hiện tại vào data item trước khi chuyển item.
  const saveCurrentItemState = () => {
    if (readOnly) return;
    if (currentItem) {
      updateCanvasItemById(setDataItems, currentItem.id, {
        annotationType,
        selectedLabels,
      });
    }
  };

  // Chuyển về item trước đó và giữ lại trạng thái item hiện tại.
  const handlePreviousItem = () => {
    saveCurrentItemState();
    shiftCanvasItemIndex(setCurrentItemIndex, -1, (dataItems || []).length);
  };

  // Chuyển sang item kế tiếp và giữ lại trạng thái item hiện tại.
  const handleNextItem = () => {
    saveCurrentItemState();
    shiftCanvasItemIndex(setCurrentItemIndex, 1, (dataItems || []).length);
  };

  // Đảm bảo các shape có labelId hợp lệ trước khi submit (tạo label mới nếu cần).
  const ensureShapeLabelsReadyForSubmit = async (resolvedProjectId) => {
    const labelByNameKey = new Map();
    const fallbackSchemaId = labelSchema?.[0]?.id ?? null;

    (labelSchema || []).forEach((schema) => {
      (schema?.labels || []).forEach((label) => {
        const labelName = normalizeLabelName(label?.name);
        if (!labelName) return;
        labelByNameKey.set(normalizeLabelKey(labelName), {
          id: label.id,
          schemaId: schema.id,
          name: labelName,
          color: label.color || "#6366f1",
        });
      });
    });

    const pendingLabelsByKey = new Map();
    const collectMissingLabelNames = (shape) => {
      if (!shape) return;
      if (shape.labelId !== null && shape.labelId !== undefined) return;

      const shapeName = normalizeLabelName(shape.name);
      if (!shapeName) return;

      const shapeKey = normalizeLabelKey(shapeName);
      if (!shapeKey || labelByNameKey.has(shapeKey)) return;
      if (DEFAULT_AUTO_SHAPE_NAME_PATTERN.test(shapeName)) return;

      pendingLabelsByKey.set(shapeKey, shapeName);
    };

    (boundingBoxes || []).forEach(collectMissingLabelNames);
    (polygons || []).forEach(collectMissingLabelNames);

    for (const labelName of pendingLabelsByKey.values()) {
      const createdLabel = await createLabelWhileAnnotating(
        resolvedProjectId,
        taskId,
        labelName,
      );
      if (!createdLabel?.id) continue;

      const createdName = normalizeLabelName(createdLabel.labelName || labelName);
      if (!createdName) continue;

      labelByNameKey.set(normalizeLabelKey(createdName), {
        id: createdLabel.id,
        schemaId: createdLabel.labelSchemaId ?? fallbackSchemaId,
        name: createdName,
        color: "#6366f1",
      });
    }

    const assignLabelIdByName = (shape) => {
      if (!shape) return shape;
      if (shape.labelId !== null && shape.labelId !== undefined) return shape;

      const shapeName = normalizeLabelName(shape.name);
      if (!shapeName) return shape;

      const matchedLabel = labelByNameKey.get(normalizeLabelKey(shapeName));
      if (!matchedLabel?.id) return shape;

      return {
        ...shape,
        labelId: matchedLabel.id,
        name: matchedLabel.name,
      };
    };

    const nextBoundingBoxes = (boundingBoxes || []).map(assignLabelIdByName);
    const nextPolygons = (polygons || []).map(assignLabelIdByName);
    const nextLabelSchema = (labelSchema || []).map((schema) => {
      const existingLabelIds = new Set(
        (schema.labels || []).map((label) => String(label.id)),
      );
      const appendedLabels = [];

      labelByNameKey.forEach((label) => {
        if (String(label.schemaId) !== String(schema.id)) return;
        if (existingLabelIds.has(String(label.id))) return;
        appendedLabels.push({
          id: label.id,
          name: label.name,
          color: label.color || "#6366f1",
        });
      });

      if (appendedLabels.length === 0) return schema;
      return {
        ...schema,
        labels: [...(schema.labels || []), ...appendedLabels],
      };
    });

    const shouldUpdateBoxes = hasIdentityDiff(boundingBoxes, nextBoundingBoxes);
    const shouldUpdatePolygons = hasIdentityDiff(polygons, nextPolygons);
    const shouldUpdateLabelSchema = hasIdentityDiff(labelSchema, nextLabelSchema);

    if (shouldUpdateBoxes) {
      updateBoundingBoxes(nextBoundingBoxes);
    }
    if (shouldUpdatePolygons) {
      updatePolygons(nextPolygons);
    }
    if (shouldUpdateLabelSchema) {
      applyOptionalSetter(setLabelSchema, nextLabelSchema);
    }

    return {
      boundingBoxes: shouldUpdateBoxes ? nextBoundingBoxes : boundingBoxes,
      polygons: shouldUpdatePolygons ? nextPolygons : polygons,
      labelSchema: shouldUpdateLabelSchema ? nextLabelSchema : labelSchema,
    };
  };

  // Nộp toàn bộ annotation của task: validate -> save từng item -> submit task -> điều hướng về danh sách.
  const handleSubmitAnnotation = async () => {
    if (readOnly || submitting) return;

    const resolvedProjectId = projectId || projectDetail.project?.id;
    if (!resolvedProjectId) {
      alert("Missing project information. Please go back and open task again.");
      return;
    }

    try {
      setSubmitting(true);

      const preparedState = await ensureShapeLabelsReadyForSubmit(
        resolvedProjectId,
      );
      const effectiveBoundingBoxes = preparedState.boundingBoxes || boundingBoxes;
      const effectivePolygons = preparedState.polygons || polygons;
      const effectiveLabelSchema = preparedState.labelSchema || labelSchema;

      const normalizedItems = dataItems.map((item) => {
        const isCurrentItem = toIdKey(item.id) === toIdKey(currentItem?.id);
        const mergedItem = isCurrentItem
          ? { ...item, annotationType, selectedLabels }
          : item;
        const resolvedType = resolveItemAnnotationType(
          mergedItem,
          effectiveBoundingBoxes,
          effectivePolygons,
        );

        return resolvedType
          ? { ...mergedItem, annotationType: resolvedType }
          : mergedItem;
      });

      const unlabeledItems = normalizedItems
        .map((item) => ({
          item,
          ...collectUnlabeledShapeStats(
            item,
            effectiveBoundingBoxes,
            effectivePolygons,
          ),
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

      const unlabeledDataItems = normalizedItems.filter(
        (item) =>
          !hasItemAnnotation(item, effectiveBoundingBoxes, effectivePolygons),
      );
      if (unlabeledDataItems.length > 0) {
        const confirmed = window.confirm(
          `You still have ${unlabeledDataItems.length} data item(s) without annotation. Do you want to submit anyway?`,
        );
        if (!confirmed) {
          return;
        }
      }

      if (isReworkMode) {
        const invalidRelabelItems = normalizedItems.filter((item) => {
          const annotationId = Number(item?.existingAnnotationId);
          return !Number.isFinite(annotationId) || annotationId <= 0;
        });

        if (invalidRelabelItems.length > 0) {
          const previewItems = invalidRelabelItems.slice(0, 5);
          const detailLines = previewItems.map(
            (item) => `- ${item.filename || `item-${item.id}`}`,
          );
          const remainingCount = invalidRelabelItems.length - previewItems.length;
          const remainingText =
            remainingCount > 0
              ? `\n- and ${remainingCount} more item${
                  remainingCount > 1 ? "s" : ""
                }`
              : "";

          alert(
            `Cannot submit relabel because some items are missing original annotation id.\nReload the relabel task and try again.\n\n${detailLines.join(
              "\n",
            )}${remainingText}`,
          );
          return;
        }
      }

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
            effectiveBoundingBoxes,
            effectivePolygons,
            effectiveLabelSchema,
          );
          const annotationId = Number(item.existingAnnotationId);
          const resolvedAnnotationId =
            Number.isFinite(annotationId) && annotationId > 0
              ? annotationId
              : null;

          return new Promise((resolve, reject) => {
            dispatch(
              saveAnnotationRequest({
                projectId: resolvedProjectId,
                annotationId: resolvedAnnotationId,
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

      const returnPath =
        backTarget === "history"
          ? "/annotator/tasks/history"
          : backTarget === "relabel"
            ? "/annotator/relabel"
            : "/annotator/tasks";
      navigate(returnPath, { replace: true });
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
