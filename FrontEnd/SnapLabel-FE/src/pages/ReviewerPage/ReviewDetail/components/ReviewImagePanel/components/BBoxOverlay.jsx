import React from "react";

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
  const boxLabelTopOffset = 20 / safeZoomScale;
  const polygonLabelTopOffset = 20 / safeZoomScale;
  const labelBottomOffset = 4 / safeZoomScale;
  const polygonLabelBottomOffset = 5 / safeZoomScale;
  const labelTextOffsetY = 13 / safeZoomScale;

  // Match object-contain: image is centered with uniform scale.
  const scale = Math.min(
    imgSize.width / naturalWidth,
    imgSize.height / naturalHeight,
  );
  const renderedWidth = naturalWidth * scale;
  const renderedHeight = naturalHeight * scale;
  const offsetX = (imgSize.width - renderedWidth) / 2;
  const offsetY = (imgSize.height - renderedHeight) / 2;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox={`0 0 ${imgSize.width} ${imgSize.height}`}
      preserveAspectRatio="none"
    >
      {boxes.map((box, i) => {
        const color = box.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
        const x = offsetX + Number(box.x || 0) * scale;
        const y = offsetY + Number(box.y || 0) * scale;
        const width = Number(box.width || 0) * scale;
        const height = Number(box.height || 0) * scale;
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

        const renderedPoints = points.map((point) => ({
          x: offsetX + point.x * scale,
          y: offsetY + point.y * scale,
        }));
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
