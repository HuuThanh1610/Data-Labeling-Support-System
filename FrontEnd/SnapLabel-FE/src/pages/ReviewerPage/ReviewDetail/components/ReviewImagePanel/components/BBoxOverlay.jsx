import React from "react";
import {
  BOX_LABEL_BOTTOM_OFFSET,
  BOX_LABEL_TOP_OFFSET,
  POLYGON_LABEL_BOTTOM_OFFSET,
  POLYGON_LABEL_TOP_OFFSET,
  getContainImageTransform,
  imagePointToCanvasPoint,
  imageRectToCanvasRect,
} from "../../../../../../helper/annotationGeometryHelper";

const FALLBACK_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const toPoint = (point) => {
  if (!point) return null;
  if (Array.isArray(point) && point.length >= 2) {
    return { x: Number(point[0] || 0), y: Number(point[1] || 0) };
  }
  if (typeof point === "object") {
    return {
      x: Number(point.x || 0),
      y: Number(point.y || 0),
    };
  }
  return null;
};

function BBoxOverlay({ boxes = [], polygons = [], imgSize, zoomScale = 1 }) {
  if (!imgSize.width || !imgSize.height) return null;
  if (!boxes.length && !polygons.length) return null;

  const naturalWidth = imgSize.naturalWidth || imgSize.width;
  const naturalHeight = imgSize.naturalHeight || imgSize.height;
  if (!naturalWidth || !naturalHeight) return null;
  const safeZoomScale =
    Number.isFinite(zoomScale) && zoomScale > 0 ? zoomScale : 1;
  const strokeWidth = 2 / safeZoomScale;
  const fontSize = 11 / safeZoomScale;
  const labelHeight = 18 / safeZoomScale;
  const labelPaddingX = 5 / safeZoomScale;
  const boxLabelTopOffset = BOX_LABEL_TOP_OFFSET / safeZoomScale;
  const polygonLabelTopOffset = POLYGON_LABEL_TOP_OFFSET / safeZoomScale;
  const labelBottomOffset = BOX_LABEL_BOTTOM_OFFSET / safeZoomScale;
  const polygonLabelBottomOffset = POLYGON_LABEL_BOTTOM_OFFSET / safeZoomScale;
  const labelTextOffsetY = 13 / safeZoomScale;

  // Reuse the same "contain + center" math as annotator canvas.
  const { scale, renderedWidth, offsetX, offsetY } =
    getContainImageTransform({
      containerWidth: imgSize.width,
      containerHeight: imgSize.height,
      imageWidth: naturalWidth,
      imageHeight: naturalHeight,
    });
  const overlayImageRef = {
    width: naturalWidth,
    height: naturalHeight,
    scaleX: scale,
    scaleY: scale,
    scale,
    offsetX,
    offsetY,
  };

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox={`0 0 ${imgSize.width} ${imgSize.height}`}
      preserveAspectRatio="none"
    >
      {boxes.map((box, i) => {
        const color = box.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
        const { left: x, top: y, width, height } = imageRectToCanvasRect(
          box,
          overlayImageRef,
        );
        const label = box.label || box.name || `Box ${i + 1}`;
        const labelWidth = Math.max(
          36 / safeZoomScale,
          (label.length * 7 + 10) / safeZoomScale,
        );
        const labelY =
          y - boxLabelTopOffset < offsetY
            ? y + labelBottomOffset
            : y - boxLabelTopOffset;
        return (
          <g key={box.id}>
            <rect
              x={x}
              y={y}
              width={width}
              height={height}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
            />
            <rect
              x={x}
              y={labelY}
              width={labelWidth}
              height={labelHeight}
              fill={color}
              rx={3}
            />
            <text
              x={x + labelPaddingX}
              y={labelY + labelTextOffsetY}
              fill="white"
              fontSize={fontSize}
              fontFamily="sans-serif"
            >
              {label}
            </text>
          </g>
        );
      })}

      {polygons.map((polygon, i) => {
        const color = polygon.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
        const rawPoints = Array.isArray(polygon.points) ? polygon.points : [];
        const points = rawPoints.map(toPoint).filter(Boolean);
        if (points.length < 3) return null;

        const renderedPoints = points.map((point) =>
          imagePointToCanvasPoint(point, overlayImageRef),
        );
        const pathData = renderedPoints
          .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
          .join(" ");
        const path = `${pathData} Z`;
        const label = polygon.label || polygon.name || `Polygon ${i + 1}`;
        const topMostPoint = renderedPoints.reduce(
          (currentTop, point) => (point.y < currentTop.y ? point : currentTop),
          renderedPoints[0],
        );
        const labelWidth = Math.max(
          52 / safeZoomScale,
          (label.length * 7 + 12) / safeZoomScale,
        );
        const maxLabelX = Math.max(offsetX, offsetX + renderedWidth - labelWidth);
        const labelX = Math.max(
          offsetX,
          Math.min(topMostPoint.x, maxLabelX),
        );
        const labelY =
          topMostPoint.y - polygonLabelTopOffset < offsetY
            ? topMostPoint.y + polygonLabelBottomOffset
            : topMostPoint.y - polygonLabelTopOffset;

        return (
          <g key={polygon.id || `polygon-${i}`}>
            <path
              d={path}
              fill={color}
              fillOpacity={0.2}
              stroke={color}
              strokeWidth={strokeWidth}
            />
            <rect
              x={labelX}
              y={labelY}
              width={labelWidth}
              height={labelHeight}
              fill={color}
              rx={3}
            />
            <text
              x={labelX + labelPaddingX}
              y={labelY + labelTextOffsetY}
              fill="white"
              fontSize={fontSize}
              fontFamily="sans-serif"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default BBoxOverlay;
