import React from "react";

function BBoxOverlay({ boxes, imgSize, boxColors }) {
  if (!boxes.length || !imgSize.width) return null;

  const viewWidth = imgSize.naturalWidth || imgSize.width;
  const viewHeight = imgSize.naturalHeight || imgSize.height;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      preserveAspectRatio="none"
    >
      {boxes.map((box, i) => (
        <g key={box.id}>
          <rect
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
            fill="none"
            stroke={boxColors[i % boxColors.length]}
            strokeWidth="2"
          />
          <rect
            x={box.x}
            y={box.y - 18}
            width={box.label.length * 7 + 10}
            height={18}
            fill={boxColors[i % boxColors.length]}
            rx={3}
          />
          <text
            x={box.x + 5}
            y={box.y - 5}
            fill="white"
            fontSize={11}
            fontFamily="sans-serif"
          >
            {box.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default BBoxOverlay;
