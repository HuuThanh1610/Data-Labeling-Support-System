import React from "react";

/**
 * Hiển thị nhãn do annotator gán (classification labels hoặc danh sách bounding box).
 * Props: item, boxColors
 */
function AnnotationInfoPanel({ item, boxColors }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">
        Nhãn của annotator
      </h3>

      {item.annotationType === "classification" && (
        <div className="flex flex-wrap gap-2">
          {item.selectedLabels.length > 0 ? (
            item.selectedLabels.map((label) => (
              <span
                key={label}
                className="px-3 py-1 bg-violet-100 text-violet-700 rounded-full text-sm font-medium"
              >
                {label}
              </span>
            ))
          ) : (
            <p className="text-slate-400 text-sm">Chưa gán nhãn</p>
          )}
        </div>
      )}

      {item.annotationType === "bounding_box" && (
        <div className="space-y-2">
          {item.boundingBoxes.length > 0 ? (
            item.boundingBoxes.map((box, i) => (
              <div key={box.id} className="flex items-center gap-2 text-sm">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: boxColors[i % boxColors.length] }}
                />
                <span className="text-slate-700 font-medium">{box.label}</span>
                <span className="text-slate-400 text-xs ml-auto">
                  {box.width}×{box.height}
                </span>
              </div>
            ))
          ) : (
            <p className="text-slate-400 text-sm">Không có bounding box</p>
          )}
        </div>
      )}
    </div>
  );
}

export default AnnotationInfoPanel;
