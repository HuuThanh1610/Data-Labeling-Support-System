import React, { useRef } from "react";
import { toast } from "react-toastify";
import { getBoxColor } from "../../../../../../helper/boundingBoxHelper";

const PolygonPanel = ({
  currentItem,
  polygons,
  selectedPolygonId,
  onSelectPolygon,
  onDeletePolygon,
  onPolygonsChange,
  labelSchema,
  readOnly,
}) => {
  const colorInputRefs = useRef({});
  const previousNamesRef = useRef({});

  const currentItemPolygons = (polygons || []).filter(
    (polygon) => String(polygon.itemId) === String(currentItem.id),
  );

  const handlePolygonRename = (polygonId, newName) => {
    onPolygonsChange(
      (polygons || []).map((polygon) =>
        polygon.id === polygonId ? { ...polygon, name: newName } : polygon,
      ),
    );
  };

  const handleColorChange = (polygonId, newColor) => {
    const normalizedNewColor = String(newColor || "").trim().toLowerCase();
    if (!normalizedNewColor) return;

    const hasDuplicateColor = currentItemPolygons.some((polygon) => {
      if (String(polygon.id) === String(polygonId)) return false;
      const polygonColor = String(
        polygon.color || getBoxColor(polygon, labelSchema) || "",
      )
        .trim()
        .toLowerCase();
      return polygonColor === normalizedNewColor;
    });

    if (hasDuplicateColor) {
      toast.warning("Moi polygon phai co ma mau khac nhau.");
      return;
    }

    onPolygonsChange(
      (polygons || []).map((polygon) =>
        polygon.id === polygonId ? { ...polygon, color: newColor } : polygon,
      ),
    );
  };

  const handleNameFocus = (polygonId, currentName, fallbackName) => {
    previousNamesRef.current[polygonId] = currentName ?? fallbackName;
  };

  const handleNameBlur = (polygonId, currentName, fallbackName) => {
    if (readOnly) return;
    if ((currentName ?? "").trim() !== "") return;

    toast.warning("Please enter a polygon name.");
    const previousName = previousNamesRef.current[polygonId] ?? fallbackName;
    onPolygonsChange(
      (polygons || []).map((polygon) =>
        polygon.id === polygonId ? { ...polygon, name: previousName } : polygon,
      ),
    );
  };

  return (
    <div>
      <h4 className="font-medium text-gray-700 mb-2">
        Polygon list ({currentItemPolygons.length})
      </h4>
      <div className="space-y-2">
        {currentItemPolygons.map((polygon, index) => {
          const polygonColor =
            polygon.color || getBoxColor(polygon, labelSchema) || "#10b981";

          return (
            <div
              key={polygon.id}
              onClick={() =>
                !readOnly &&
                onSelectPolygon?.(
                  String(selectedPolygonId) === String(polygon.id)
                    ? null
                    : polygon.id,
                )
              }
              className={`border rounded-lg p-2 ${readOnly ? "" : "cursor-pointer"} ${
                String(selectedPolygonId) === String(polygon.id)
                  ? "border-blue-300 bg-blue-50"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1 gap-2">
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      className={`w-4 h-4 rounded border transition-transform ${
                        readOnly
                          ? "cursor-not-allowed"
                          : "cursor-pointer hover:scale-110"
                      }`}
                      style={{ backgroundColor: polygonColor }}
                      title={readOnly ? "" : "Click to change color"}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!readOnly) colorInputRefs.current[polygon.id]?.click();
                      }}
                    />
                    <input
                      ref={(element) => {
                        colorInputRefs.current[polygon.id] = element;
                      }}
                      type="color"
                      value={polygonColor}
                      onClick={(event) => event.stopPropagation()}
                      onChange={(event) =>
                        !readOnly &&
                        handleColorChange(polygon.id, event.target.value)
                      }
                      className="absolute inset-0 opacity-0 w-0 h-0 pointer-events-none"
                      tabIndex={-1}
                      disabled={readOnly}
                    />
                  </div>

                  <input
                    type="text"
                    value={polygon.name ?? `Polygon ${index + 1}`}
                    onFocus={() =>
                      handleNameFocus(
                        polygon.id,
                        polygon.name,
                        `Polygon ${index + 1}`,
                      )
                    }
                    onChange={(event) =>
                      !readOnly &&
                      handlePolygonRename(polygon.id, event.target.value)
                    }
                    onBlur={() =>
                      handleNameBlur(
                        polygon.id,
                        polygon.name,
                        `Polygon ${index + 1}`,
                      )
                    }
                    readOnly={readOnly}
                    className={`text-sm font-medium bg-transparent border-none outline-none flex-1 min-w-0 px-1 py-0.5 ${
                      readOnly
                        ? "cursor-default"
                        : "hover:bg-white hover:border-gray-300 hover:border rounded"
                    }`}
                    placeholder={`Polygon ${index + 1}`}
                  />
                </div>

                <button
                  onClick={() => !readOnly && onDeletePolygon(polygon.id)}
                  disabled={readOnly}
                  className={`text-sm ml-2 px-2 py-1 shrink-0 ${
                    readOnly
                      ? "text-gray-300 cursor-not-allowed"
                      : "text-red-500 hover:text-red-700"
                  }`}
                  title={readOnly ? "" : "Delete polygon"}
                >
                  x
                </button>
              </div>

              <div className="text-xs text-gray-500 mt-1 ml-6">
                {(polygon.points || []).length} vertices
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PolygonPanel;
