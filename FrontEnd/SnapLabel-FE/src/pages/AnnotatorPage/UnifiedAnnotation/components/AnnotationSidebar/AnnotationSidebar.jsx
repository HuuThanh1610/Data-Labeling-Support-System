import React from "react";
import BoundingBoxPanel from "./components/BoundingBoxPanel";

/**
 * Sidebar phải: chọn kiểu gán nhãn + panel classification/bbox tương ứng.
 * Props:
 *   annotationType, isTypeLocked, labelSchema,
 *   selectedLabels, currentItem, boundingBoxes,
 *   onTypeChange(type), onLabelSelect(schemaId, labelId), onDeleteBox(boxId)
 */
const TYPE_LABELS = {
  classification: {
    label: "Image classification",
    desc: "Assign labels to the whole image",
  },
  bounding_box: {
    label: "Object detection",
    desc: "Draw boxes around objects in the image",
  },
};

function AnnotationSidebar({
  annotationType,
  isTypeLocked,
  schemaAnnotationType,
  labelSchema,
  selectedLabels,
  currentItem,
  boundingBoxes,
  selectedBoxId,
  onTypeChange,
  onLabelSelect,
  onDeleteBox,
  onBoxesChange,
  onBoxLabelAssign,
  readOnly,
}) {
  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      {/* Type picker - ẩn nếu schema đã xác định type */}
      {schemaAnnotationType ? (
        <div className="border-b border-gray-200 p-4">
          <h3 className="text-lg font-medium text-gray-900">
            {TYPE_LABELS[schemaAnnotationType]?.label}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {TYPE_LABELS[schemaAnnotationType]?.desc}
          </p>
        </div>
      ) : (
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
      )}

      {/* Classification label panel */}
      {annotationType === "classification" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Choose labels
          </h3>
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
                        onClick={() =>
                          !readOnly && onLabelSelect(schema.id, label.id)
                        }
                        disabled={readOnly}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : readOnly
                              ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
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
            readOnly={readOnly}
          />
          <div className="mt-6">
            <h4 className="font-medium text-gray-700 mb-2">Available labels</h4>
            {!selectedBoxId && (
              <p className="text-xs text-gray-400 mb-2">
                Select a box to assign a label
              </p>
            )}
            <div className="space-y-2">
              {labelSchema.map((schema) => (
                <div key={schema.id}>
                  <h5 className="text-sm font-medium text-gray-600 mb-1">
                    {schema.name}
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {schema.labels.map((label) => {
                      const assignedBox = selectedBoxId
                        ? boundingBoxes.find((b) => b.id === selectedBoxId)
                        : null;
                      const isAssigned = assignedBox?.labelId === label.id;
                      return (
                        <button
                          key={label.id}
                          disabled={!selectedBoxId || readOnly}
                          onClick={() =>
                            !readOnly &&
                            selectedBoxId &&
                            onBoxLabelAssign(selectedBoxId, label.id)
                          }
                          className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                            isAssigned
                              ? "text-white border-transparent"
                              : selectedBoxId && !readOnly
                                ? "border-gray-300 text-gray-700 bg-white hover:border-gray-500 cursor-pointer"
                                : "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                          }`}
                          style={
                            isAssigned
                              ? {
                                  backgroundColor: label.color,
                                  borderColor: label.color,
                                }
                              : {}
                          }
                        >
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-1"
                            style={{ backgroundColor: label.color }}
                          />
                          {label.name}
                        </button>
                      );
                    })}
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
          <p className="text-sm text-gray-400">
            Choose an annotation type to get started
          </p>
        </div>
      )}
    </div>
  );
}

export default AnnotationSidebar;
