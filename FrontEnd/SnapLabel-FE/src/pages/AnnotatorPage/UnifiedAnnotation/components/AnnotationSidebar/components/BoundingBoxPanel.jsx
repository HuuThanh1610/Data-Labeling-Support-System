import React, { useRef } from "react";
import { useBoundingBoxSync } from "../../../../../../hooks/useBoundingBoxSync";

const BoundingBoxPanel = ({
  currentItem,
  boundingBoxes,
  onDeleteBox,
  onBoxesChange,
  labelSchema,
  readOnly,
}) => {
  const colorInputRefs = useRef({});

  const { getBoxColor } = useBoundingBoxSync(
    null,
    null,
    boundingBoxes,
    currentItem?.id,
    labelSchema,
    false,
  );

  const currentItemBoxes = boundingBoxes.filter(
    (box) => box.itemId === currentItem.id,
  );

  const handleBoxRename = (boxId, newName) => {
    onBoxesChange(
      boundingBoxes.map((b) => (b.id === boxId ? { ...b, name: newName } : b)),
    );
  };

  const handleColorChange = (boxId, newColor) => {
    onBoxesChange(
      boundingBoxes.map((b) =>
        b.id === boxId ? { ...b, color: newColor } : b,
      ),
    );
  };

  return (
    <div>
      <h4 className="font-medium text-gray-700 mb-2">
        Box list ({currentItemBoxes.length})
      </h4>
      <div className="space-y-2">
        {currentItemBoxes.map((box, index) => {
          const boxColor =
            box.color || (getBoxColor ? getBoxColor(box) : "#ef4444");

          return (
            <div
              key={box.id}
              className="border border-gray-200 rounded-lg p-2 hover:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1 gap-2">
                  {/* Color picker trigger */}
                  <div className="relative shrink-0">
                    <div
                      className={`w-4 h-4 rounded border transition-transform ${readOnly ? "cursor-not-allowed" : "cursor-pointer hover:scale-110"}`}
                      style={{ backgroundColor: boxColor }}
                      title={readOnly ? "" : "Click to change color"}
                      onClick={() =>
                        !readOnly && colorInputRefs.current[box.id]?.click()
                      }
                    />
                    <input
                      ref={(el) => (colorInputRefs.current[box.id] = el)}
                      type="color"
                      value={boxColor}
                      onChange={(e) =>
                        !readOnly && handleColorChange(box.id, e.target.value)
                      }
                      className="absolute inset-0 opacity-0 w-0 h-0 pointer-events-none"
                      tabIndex={-1}
                      disabled={readOnly}
                    />
                  </div>

                  {/* Editable box name */}
                  <input
                    type="text"
                    value={box.name || `Box ${index + 1}`}
                    onChange={(e) =>
                      !readOnly && handleBoxRename(box.id, e.target.value)
                    }
                    readOnly={readOnly}
                    className={`text-sm font-medium bg-transparent border-none outline-none flex-1 min-w-0 px-1 py-0.5 ${readOnly ? "cursor-default" : "hover:bg-white hover:border-gray-300 hover:border rounded"}`}
                    placeholder={`Box ${index + 1}`}
                  />
                </div>

                <button
                  onClick={() => !readOnly && onDeleteBox(box.id)}
                  disabled={readOnly}
                  className={`text-sm ml-2 px-2 py-1 shrink-0 ${readOnly ? "text-gray-300 cursor-not-allowed" : "text-red-500 hover:text-red-700"}`}
                  title={readOnly ? "" : "Delete box"}
                >
                  ✕
                </button>
              </div>

              <div className="text-xs text-gray-500 mt-1 ml-6">
                ({Math.round(box.x)}, {Math.round(box.y)}) &nbsp;
                {Math.round(box.width)}&times;{Math.round(box.height)}px
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BoundingBoxPanel;
