import {
  BOX_COLORS,
  getBoxColor,
  hexToRgba,
} from "./boundingBoxHelper";
import {
  clampValue,
  getImageTransformFromRef,
  POLYGON_CANVAS_LABEL_TOP_OFFSET,
  POLYGON_LABEL_BOTTOM_OFFSET,
} from "./annotationGeometryHelper";

export const clampPolygonValue = clampValue;

// Tính khoảng cách Euclid giữa 2 điểm trên canvas.
export const getPolygonDistance = (pointA, pointB) =>
  Math.hypot(
    (pointA?.x || 0) - (pointB?.x || 0),
    (pointA?.y || 0) - (pointB?.y || 0),
  );

// Tính vị trí label polygon gần điểm cao nhất, đồng thời không để label tràn khỏi vùng ảnh render.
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
  const { offsetX, offsetY, renderedWidth } = getImageTransformFromRef(imageRef);
  const estimatedLabelWidth = Math.max(48, String(labelText || "").length * 7 + 10);
  const maxLabelX = Math.max(offsetX, offsetX + renderedWidth - estimatedLabelWidth);
  // Giữ label gần đỉnh cao nhất nhưng không vượt khỏi vùng ảnh đã render.
  const x = clampPolygonValue(topMostPoint.x, offsetX, maxLabelX);
  const y =
    topMostPoint.y - POLYGON_CANVAS_LABEL_TOP_OFFSET < offsetY
      ? topMostPoint.y + POLYGON_LABEL_BOTTOM_OFFSET
      : topMostPoint.y - POLYGON_CANVAS_LABEL_TOP_OFFSET;

  return { x, y };
};

// Chọn màu tiếp theo chưa dùng cho polygon mới trong cùng item.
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

// Lấy màu polygon theo label schema (dùng chung logic với box).
export const getPolygonColor = (polygon, labelSchema) =>
  getBoxColor(polygon, labelSchema);

export { hexToRgba };
