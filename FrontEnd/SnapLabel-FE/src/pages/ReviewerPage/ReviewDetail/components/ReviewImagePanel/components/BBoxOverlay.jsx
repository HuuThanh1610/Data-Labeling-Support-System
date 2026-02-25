import React from "react";

function BBoxOverlay({ boxes, imgSize, boxColors }) {
  if (!boxes.length || !imgSize.width) return null;
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={imgSize.width}
      height={imgSize.height}
      viewBox={`0 0 ${imgSize.naturalWidth || imgSize.width} ${imgSize.naturalHeight || imgSize.height}`}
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
