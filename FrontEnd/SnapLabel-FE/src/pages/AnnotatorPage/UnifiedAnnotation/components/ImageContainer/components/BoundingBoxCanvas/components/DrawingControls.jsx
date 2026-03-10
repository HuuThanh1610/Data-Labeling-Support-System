import React from "react";

const DrawingControls = ({ onResetZoom }) => {
  return (
    <div className="absolute top-2 right-2 z-10">
      <button
        onClick={onResetZoom}
        className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
        title="Reset zoom"
      >
        Reset
      </button>
    </div>
  );
};

export default DrawingControls;
