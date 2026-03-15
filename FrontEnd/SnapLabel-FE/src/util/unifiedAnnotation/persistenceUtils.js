import { hasItemAnnotation } from "./annotationResultUtils";
import {
  saveOrRemoveFromStorage,
  saveToStorage,
} from "./storageUtils";

export const countAnnotatedItems = ({
  annotations = [],
  dataItems = [],
  boundingBoxes = [],
  polygons = [],
}) =>
  new Set([
    ...annotations.map((annotation) => annotation.itemId),
    ...dataItems
      .filter((item) => hasItemAnnotation(item, boundingBoxes, polygons))
      .map((item) => item.id),
  ]).size;

export const buildLabeledItemsSnapshot = ({
  dataItems = [],
  boundingBoxes = [],
  polygons = [],
}) =>
  dataItems
    .map((item) => {
      const hasBoxes = boundingBoxes.some((box) => box.itemId === item.id);
      const hasPolygons = polygons.some((polygon) => polygon.itemId === item.id);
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

export const persistShapeCollection = ({
  readOnly = false,
  storageKey,
  items = [],
}) => {
  if (readOnly || !storageKey) return;
  saveOrRemoveFromStorage(storageKey, items);
};

export const persistAnnotationsSnapshot = ({
  readOnly = false,
  storageKey,
  annotations = [],
}) => {
  if (readOnly || !storageKey) return;
  saveOrRemoveFromStorage(storageKey, annotations);
};

export const persistLabeledItemsSnapshot = ({
  readOnly = false,
  storageKey,
  dataItems = [],
  boundingBoxes = [],
  polygons = [],
}) => {
  if (readOnly || !storageKey) return;
  const labeledItems = buildLabeledItemsSnapshot({
    dataItems,
    boundingBoxes,
    polygons,
  });
  saveOrRemoveFromStorage(storageKey, labeledItems);
};

export const persistTaskProgressSnapshot = ({
  readOnly = false,
  progressStorageKey,
  annotations = [],
  dataItems = [],
  boundingBoxes = [],
  polygons = [],
}) => {
  if (readOnly || !progressStorageKey || dataItems.length === 0) return;
  const annotatedCount = countAnnotatedItems({
    annotations,
    dataItems,
    boundingBoxes,
    polygons,
  });
  saveToStorage(progressStorageKey, {
    completedItems: annotatedCount,
    itemsCount: dataItems.length,
  });
};
