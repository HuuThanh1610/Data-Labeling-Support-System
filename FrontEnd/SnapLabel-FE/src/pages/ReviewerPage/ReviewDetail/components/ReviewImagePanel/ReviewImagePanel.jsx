import React from "react";
import BBoxOverlay from "./components/BBoxOverlay";

/**
 * Panel hiển thị ảnh kèm overlay bounding box (nếu có).
 * Props: item, imgSize, onImgLoad
 */
function ReviewImagePanel({ item, imgSize, onImgLoad, boxColors }) {
  return (
    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">
          Item #{item.id}
        </span>
        <span
          className={`px-2 py-0.5 text-xs rounded-full font-medium ${
            item.annotationType === "classification"
              ? "bg-violet-100 text-violet-700"
              : "bg-sky-100 text-sky-700"
          }`}
        >
          {item.annotationType === "classification"
            ? "Phân loại ảnh"
            : "Phát hiện đối tượng"}
        </span>
      </div>
      <div
        className="relative w-full bg-slate-50 flex items-center justify-center"
        style={{ minHeight: 360 }}
      >
        <img
          src={item.imageUrl}
          alt={`Item ${item.id}`}
          className="max-w-full max-h-125 object-contain"
          onLoad={(e) =>
            onImgLoad({
              width: e.target.offsetWidth,
              height: e.target.offsetHeight,
              naturalWidth: e.target.naturalWidth,
              naturalHeight: e.target.naturalHeight,
            })
          }
        />
        {item.annotationType === "bounding_box" && (
          <BBoxOverlay
            boxes={item.boundingBoxes}
            imgSize={imgSize}
            boxColors={boxColors}
          />
        )}
      </div>
    </div>
  );
}

export default ReviewImagePanel;
