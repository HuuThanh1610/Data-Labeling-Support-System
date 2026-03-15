import {
  buildCocoBoundingBoxResult,
  buildCocoClassificationResult,
  buildCocoPolygonResult,
  isCocoResultData,
  parseCocoResultData,
} from "../../helper/cocoAnnotationHelper";

const buildClassificationResult = (item, labelSchema) =>
  buildCocoClassificationResult(item, item.selectedLabels || [], labelSchema);

const buildBoundingBoxResult = (item, boundingBoxes, labelSchema) =>
  buildCocoBoundingBoxResult(item, boundingBoxes, labelSchema);

const buildPolygonResult = (item, polygons, labelSchema) =>
  buildCocoPolygonResult(item, polygons, labelSchema);

export const toIdKey = (value) => String(value ?? "");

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

export const resolveItemAnnotationType = (item, boundingBoxes, polygons) => {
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

export const hasItemAnnotation = (item, boundingBoxes, polygons) => {
  const itemType = resolveItemAnnotationType(item, boundingBoxes, polygons);
  const stats = collectItemAnnotationStats(item, boundingBoxes, polygons);

  if (itemType === "bounding_box") return stats.hasLabeledBoxes;
  if (itemType === "polygon") return stats.hasLabeledPolygons;
  if (itemType === "classification") return stats.hasLabels;
  return stats.hasLabels || stats.hasLabeledBoxes || stats.hasLabeledPolygons;
};

export const collectUnlabeledShapeStats = (item, boundingBoxes, polygons) => {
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

export const resolveLatestShapeIdForItem = (shapes, itemId) => {
  const itemKey = toIdKey(itemId);
  const currentItemShapes = (shapes || []).filter(
    (shape) => toIdKey(shape?.itemId) === itemKey,
  );
  if (currentItemShapes.length === 0) return null;
  return currentItemShapes[currentItemShapes.length - 1]?.id ?? null;
};

export const buildItemResultData = (
  item,
  boundingBoxes,
  polygons,
  labelSchema,
) => {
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

export const isBoundingBoxResultData = (resultData) => {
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

export const isPolygonResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") return false;
  if (isCocoResultData(resultData)) {
    const parsed = parseCocoResultData(resultData);
    return parsed?.annotationType === "polygon";
  }
  if (String(resultData.type || "").toLowerCase() === "polygon") return true;
  if (Array.isArray(resultData.polygons) && resultData.polygons.length > 0)
    return true;
  return Array.isArray(resultData.points) && resultData.points.length > 0;
};
