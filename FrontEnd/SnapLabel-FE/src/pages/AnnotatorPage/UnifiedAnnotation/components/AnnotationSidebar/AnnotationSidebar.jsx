import React from "react";
import BoundingBoxPanel from "./components/BoundingBoxPanel";
import PolygonPanel from "./components/PolygonPanel";

/**
 * Sidebar phải: chọn kiểu gán nhãn + panel theo annotation type.
 */
const TYPE_LABELS = {
  classification: {
    label: "Image classification",
    desc: "Assign labels to the whole image",
  },
  bounding_box: {
    label: "Bounding box",
    desc: "Draw boxes around objects in the image",
  },
  polygon: {
    label: "Polygon",
    desc: "Draw polygon regions around objects in the image",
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
  polygons,
  selectedBoxId,
  selectedPolygonId,
  onTypeChange,
  onLabelSelect,
  onBoxSelect,
  onPolygonSelect,
  onDeleteBox,
  onDeletePolygon,
  onBoxesChange,
  onPolygonsChange,
  onBoxLabelAssign,
  onPolygonLabelAssign,
  activeBoxLabelId,
  activePolygonLabelId,
  readOnly,
}) {
  const classificationSchemas = labelSchema.filter(
    (schema) => schema.type === "classification",
  );
  const visibleClassificationSchemas =
    classificationSchemas.length > 0 ? classificationSchemas : labelSchema;
  const resolvedType = annotationType || schemaAnnotationType || "";
  const currentTypeLabel = TYPE_LABELS[resolvedType]?.label || "Not selected";
  const currentTypeDesc = TYPE_LABELS[resolvedType]?.desc || "";

  const selectedBox =
    selectedBoxId === null
      ? null
      : (boundingBoxes || []).find(
          (box) =>
            String(box.id) === String(selectedBoxId) &&
            String(box.itemId) === String(currentItem?.id),
        ) || null;
  const selectedBoxLabelId = selectedBox?.labelId ?? null;
  const highlightedBoxLabelId = selectedBoxLabelId ?? activeBoxLabelId ?? null;

  const selectedPolygon =
    selectedPolygonId === null
      ? null
      : (polygons || []).find(
          (polygon) =>
            String(polygon.id) === String(selectedPolygonId) &&
            String(polygon.itemId) === String(currentItem?.id),
        ) || null;
  const selectedPolygonLabelId = selectedPolygon?.labelId ?? null;
  const highlightedPolygonLabelId =
    selectedPolygonLabelId ?? activePolygonLabelId ?? null;

  return (
    <div
      className="w-80 bg-white border-l border-gray-200 flex flex-col"
      data-annotation-sidebar="true"
    >
      {schemaAnnotationType ? (
        <div className="border-b border-gray-200 p-4">
          <h3 className="text-sm font-medium text-gray-700">
            Current annotation type
          </h3>
          <p className="text-lg font-medium text-gray-900 mt-1">
            {currentTypeLabel}
          </p>
          {currentTypeDesc && (
            <p className="text-sm text-gray-500 mt-1">{currentTypeDesc}</p>
          )}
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
              {
                value: "polygon",
                label: "Polygon",
                desc: "Draw polygon regions around objects",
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
                  onChange={(event) => onTypeChange(event.target.value)}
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
          {annotationType && (
            <p className="text-xs text-gray-500 mt-3">
              Current annotation type: {currentTypeLabel}
            </p>
          )}
        </div>
      )}

      {annotationType === "classification" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Choose labels
          </h3>
          <div className="space-y-6">
            {visibleClassificationSchemas.map((schema) => (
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

      {annotationType === "bounding_box" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Annotation details
          </h3>
          <BoundingBoxPanel
            currentItem={currentItem}
            boundingBoxes={boundingBoxes}
            selectedBoxId={selectedBoxId}
            onSelectBox={onBoxSelect}
            onDeleteBox={onDeleteBox}
            onBoxesChange={onBoxesChange}
            labelSchema={labelSchema}
            readOnly={readOnly}
          />
          <div className="mt-6">
            <h4 className="font-medium text-gray-700 mb-2">Available labels</h4>
            <div className="space-y-2">
              {labelSchema.map((schema) => (
                <div key={schema.id}>
                  <h5 className="text-sm font-medium text-gray-600 mb-1">
                    {schema.name}
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {schema.labels.map((label) => {
                      const isSelectedForBox =
                        highlightedBoxLabelId !== null &&
                        String(highlightedBoxLabelId) === String(label.id);
                      return (
                        <button
                          key={label.id}
                          type="button"
                          onClick={() =>
                            !readOnly &&
                            onBoxLabelAssign?.(selectedBox?.id ?? null, label.id)
                          }
                          disabled={readOnly}
                          className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                            isSelectedForBox
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : readOnly
                                ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                                : "border-gray-200 text-gray-700 bg-gray-50 hover:border-blue-300 hover:bg-blue-50"
                          }`}
                        >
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

      {annotationType === "polygon" && (
        <div className="flex-1 p-4 overflow-auto">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Annotation details
          </h3>
          <PolygonPanel
            currentItem={currentItem}
            polygons={polygons}
            selectedPolygonId={selectedPolygonId}
            onSelectPolygon={onPolygonSelect}
            onDeletePolygon={onDeletePolygon}
            onPolygonsChange={onPolygonsChange}
            labelSchema={labelSchema}
            readOnly={readOnly}
          />
          <div className="mt-6">
            <h4 className="font-medium text-gray-700 mb-2">Available labels</h4>
            <div className="space-y-2">
              {labelSchema.map((schema) => (
                <div key={schema.id}>
                  <h5 className="text-sm font-medium text-gray-600 mb-1">
                    {schema.name}
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {schema.labels.map((label) => {
                      const isSelectedForPolygon =
                        highlightedPolygonLabelId !== null &&
                        String(highlightedPolygonLabelId) === String(label.id);
                      return (
                        <button
                          key={label.id}
                          type="button"
                          onClick={() =>
                            !readOnly &&
                            onPolygonLabelAssign?.(
                              selectedPolygon?.id ?? null,
                              label.id,
                            )
                          }
                          disabled={readOnly}
                          className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                            isSelectedForPolygon
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : readOnly
                                ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                                : "border-gray-200 text-gray-700 bg-gray-50 hover:border-blue-300 hover:bg-blue-50"
                          }`}
                        >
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
