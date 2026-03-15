import {
  BOX_COLORS,
  getBoxColor,
  hexToRgba,
} from "./boundingBoxHelper";

const POLYGON_LABEL_TOP_OFFSET = 19;
const POLYGON_LABEL_BOTTOM_OFFSET = 5;

export const clampPolygonValue = (value, min, max) =>
  Math.min(max, Math.max(min, value));

export const getPolygonDistance = (pointA, pointB) =>
  Math.hypot(
    (pointA?.x || 0) - (pointB?.x || 0),
    (pointA?.y || 0) - (pointB?.y || 0),
  );

export const resolvePolygonLabelPosition = (
  canvasPoints,
  labelText,
  imageRef,
) => {
  if (!Array.isArray(canvasPoints) || canvasPoints.length === 0 || !imageRef) {
    return { x: 0, y: 0 };
  }

  const topMostPoint = canvasPoints.reduce(
    (currentTop, point) => (point.y < currentTop.y ? point : currentTop),
    canvasPoints[0],
  );
  const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
  const offsetX = imageRef.offsetX ?? 0;
  const offsetY = imageRef.offsetY ?? 0;
  const renderedWidth = (imageRef.width ?? 0) * scaleX;
  const estimatedLabelWidth = Math.max(48, String(labelText || "").length * 7 + 10);
  const maxLabelX = Math.max(offsetX, offsetX + renderedWidth - estimatedLabelWidth);
  const x = clampPolygonValue(topMostPoint.x, offsetX, maxLabelX);
  const y =
    topMostPoint.y - POLYGON_LABEL_TOP_OFFSET < offsetY
      ? topMostPoint.y + POLYGON_LABEL_BOTTOM_OFFSET
      : topMostPoint.y - POLYGON_LABEL_TOP_OFFSET;

  return { x, y };
};

export const getNextPolygonColor = (currentPolygons = []) => {
  const usedColors = new Set(
    (currentPolygons || [])
      .map((polygon) => String(polygon.color || "").trim().toLowerCase())
      .filter(Boolean),
  );

  const availableColor = BOX_COLORS.find(
    (color) => !usedColors.has(color.toLowerCase()),
  );

  return availableColor || BOX_COLORS[0];
};

export const getPolygonColor = (polygon, labelSchema) =>
  getBoxColor(polygon, labelSchema);

export { hexToRgba };
