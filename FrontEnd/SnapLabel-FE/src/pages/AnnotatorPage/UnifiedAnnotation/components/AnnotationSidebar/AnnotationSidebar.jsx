import React from "react";
import BoundingBoxPanel from "./components/BoundingBoxPanel";

/**
 * Sidebar phải: chọn kiểu gán nhãn + panel classification/bbox tương ứng.
 * Props:
 *   annotationType, isTypeLocked, labelSchema,
 *   selectedLabels, currentItem, boundingBoxes,
 *   onTypeChange(type), onLabelSelect(schemaId, labelId), onDeleteBox(boxId)
 */
function AnnotationSidebar({
  annotationType,
  isTypeLocked,
  labelSchema,
  selectedLabels,
  currentItem,
  boundingBoxes,
  onTypeChange,
  onLabelSelect,
  onDeleteBox,
  onBoxesChange,
}) {
  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      {/* Type picker */}
      <div className="border-b border-gray-200 p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Choose annotation type
        </h3>
        <div className="space-y-2">
          {[
            {
              value: "classification",
              label: "Image classification",
              desc: "Assign labels to the whole image",
            },
            {
              value: "bounding_box",
              label: "Object detection",
              desc: "Draw boxes around objects in the image",
            },
          ].map(({ value, label, desc }) => (
            <label
              key={value}
              className={`flex items-center ${
                isTypeLocked && annotationType !== value ? "opacity-50" : ""
              }`}
            >
              <input
                type="radio"
                name="annotationType"
                value={value}
                checked={annotationType === value}
                onChange={(e) => onTypeChange(e.target.value)}
                disabled={isTypeLocked && annotationType !== value}
                className="mr-3"
              />
              <div>
                <div className="font-medium">{label}</div>
                <div className="text-sm text-gray-500">{desc}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Classification label panel */}
      {annotationType === "classification" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Choose labels</h3>
          <div className="space-y-6">
            {labelSchema.map((schema) => (
              <div key={schema.id}>
                <h4 className="font-medium text-gray-700 mb-2">
                  {schema.name}
                </h4>
                <div className="space-y-2">
                  {schema.labels.map((label) => {
                    const isSelected = selectedLabels.some(
                      (item) => item.labelId === label.id,
                    );
                    return (
                      <button
                        key={label.id}
                        onClick={() => onLabelSelect(schema.id, label.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center">
                          <div
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: label.color }}
                          />
                          {label.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bounding box side panel */}
      {annotationType === "bounding_box" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Object detection
          </h3>
          <BoundingBoxPanel
            currentItem={currentItem}
            boundingBoxes={boundingBoxes}
            onDeleteBox={onDeleteBox}
            onBoxesChange={onBoxesChange}
            labelSchema={labelSchema}
          />
          <div className="mt-6">
            <h4 className="font-medium text-gray-700 mb-2">Available labels</h4>
            <div className="space-y-2">
              {labelSchema
                .filter((schema) => !["Quality", "Chất lượng"].includes(schema.name))
                .map((schema) => (
                  <div key={schema.id}>
                    <h5 className="text-sm font-medium text-gray-600 mb-1">
                      {schema.name}
                    </h5>
                    <div className="flex flex-wrap gap-1">
                      {schema.labels.map((label) => (
                        <span
                          key={label.id}
                          className="px-2 py-1 text-xs rounded-full border border-gray-300 text-gray-700 bg-gray-100"
                        >
                          {label.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Chưa chọn kiểu */}
      {!annotationType && (
        <div className="flex-1 p-4 flex items-center justify-center">
          <p className="text-sm text-gray-400">Choose an annotation type to get started</p>
        </div>
      )}
    </div>
  );
}

export default AnnotationSidebar;

