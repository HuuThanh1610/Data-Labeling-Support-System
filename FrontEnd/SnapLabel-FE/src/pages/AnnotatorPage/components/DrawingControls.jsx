import React from "react";

const DrawingControls = ({ onZoomIn, onZoomOut, onResetZoom }) => {
  return (
    <div className="absolute top-2 right-2 z-10">
      <div className="flex gap-2 mb-2">
        <button
          onClick={onZoomIn}
          className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50 font-bold"
          title="Phóng to"
        >
          +
        </button>
        <button
          onClick={onZoomOut}
          className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50 font-bold"
          title="Thu nhỏ"
        >
          −
        </button>
        <button
          onClick={onResetZoom}
          className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
          title="Đặt lại zoom"
        >
          Đặt lại
        </button>
      </div>
      <div className="bg-white shadow rounded px-2 py-1 text-xs text-gray-600">
        <div>🖱️ Space + Kéo để di chuyển</div>
      </div>
    </div>
  );
};

export default DrawingControls;
