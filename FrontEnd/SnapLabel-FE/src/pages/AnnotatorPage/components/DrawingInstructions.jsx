import React from "react";

const DrawingInstructions = ({ isDrawing }) => {
  return (
    <div className="mt-2 text-xs text-slate-500 text-center space-y-1">
      <div>
        {isDrawing
          ? "Click 4 points to create bounding box • Esc to cancel"
          : "Click box to select • Delete key to remove"}
      </div>
      <div className="text-[10px] text-slate-400">
        Hold Space: Scroll to zoom • Drag to pan
      </div>
    </div>
  );
};

export default DrawingInstructions;
