import React from "react";

function AnnotationInfoPanel({ item }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Annotator Labels</h3>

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
            <p className="text-slate-400 text-sm">No labels assigned</p>
          )}
        </div>
      )}

      {item.annotationType === "bounding_box" && (
        <div className="space-y-2">
          {item.boundingBoxes.length > 0 ? (
            item.boundingBoxes.map((box) => (
              <div key={box.id} className="flex items-center gap-2 text-sm">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: box.color || "#3b82f6" }}
                />
                <span className="text-slate-700 font-medium">{box.label}</span>
              </div>
            ))
          ) : (
            <p className="text-slate-400 text-sm">No bounding boxes</p>
          )}
        </div>
      )}

      {item.annotationType === "polygon" && (
        <div className="space-y-2">
          {item.polygons?.length > 0 ? (
            item.polygons.map((polygon) => (
              <div key={polygon.id} className="flex items-center gap-2 text-sm">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: polygon.color || "#10b981" }}
                />
                <span className="text-slate-700 font-medium">
                  {polygon.label || polygon.name}
                </span>
              </div>
            ))
          ) : (
            <p className="text-slate-400 text-sm">No labels</p>
          )}
        </div>
      )}
    </div>
  );
}

export default AnnotationInfoPanel;
