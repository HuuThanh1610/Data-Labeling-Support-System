import React, { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { getBoxColor } from "../../../../../../helper/boundingBoxHelper";

const BoundingBoxPanel = ({
  currentItem,
  boundingBoxes,
  selectedBoxId,
  onSelectBox,
  onDeleteBox,
  onBoxesChange,
  labelSchema,
  readOnly,
}) => {
  const panelRef = useRef(null);
  const colorInputRefs = useRef({});
  const previousNamesRef = useRef({});

  const currentItemBoxes = boundingBoxes.filter(
    (box) => String(box.itemId) === String(currentItem.id),
  );

  const handleBoxRename = (boxId, newName) => {
    onBoxesChange(
      boundingBoxes.map((b) => (b.id === boxId ? { ...b, name: newName } : b)),
    );
  };

  const handleColorChange = (boxId, newColor) => {
    const normalizedNewColor = String(newColor || "").trim().toLowerCase();
    if (!normalizedNewColor) return;

      const hasDuplicateColor = currentItemBoxes.some((box) => {
        if (String(box.id) === String(boxId)) return false;
        const boxColor = String(
        box.color || getBoxColor(box, labelSchema) || "",
      )
        .trim()
        .toLowerCase();
      return boxColor === normalizedNewColor;
    });

    if (hasDuplicateColor) {
      toast.warning("Moi box phai co ma mau khac nhau.");
      return;
    }

    onBoxesChange(
      boundingBoxes.map((b) =>
        b.id === boxId ? { ...b, color: newColor } : b,
      ),
    );
  };

  const handleNameFocus = (boxId, currentName, fallbackName) => {
    previousNamesRef.current[boxId] = currentName ?? fallbackName;
  };

  const handleNameBlur = (boxId, currentName, fallbackName) => {
    if (readOnly) return;
    if ((currentName ?? "").trim() !== "") return;

    toast.warning("Please enter a box name.");
    const previousName = previousNamesRef.current[boxId] ?? fallbackName;
    onBoxesChange(
      boundingBoxes.map((b) =>
        b.id === boxId ? { ...b, name: previousName } : b,
      ),
    );
  };

  useEffect(() => {
    const handleDocumentMouseDown = (event) => {
      if (!onSelectBox || selectedBoxId === null) return;
      if (panelRef.current?.contains(event.target)) return;

      const isCanvasArea =
        event.target?.closest?.(".canvas-container-no-scroll") ||
        event.target?.closest?.(".canvas-container") ||
        event.target?.classList?.contains?.("upper-canvas") ||
        event.target?.classList?.contains?.("lower-canvas");

      const isSidebarArea = event.target?.closest?.("[data-annotation-sidebar='true']");
      if (isCanvasArea || isSidebarArea) return;
      onSelectBox(null);
    };

    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleDocumentMouseDown);
    };
  }, [onSelectBox, selectedBoxId]);

  return (
    <div ref={panelRef}>
      <h4 className="font-medium text-gray-700 mb-2">
        Box list ({currentItemBoxes.length})
      </h4>
      <div className="space-y-2">
        {currentItemBoxes.map((box, index) => {
          const boxColor = box.color || getBoxColor(box, labelSchema) || "#ef4444";

          return (
            <div
              key={box.id}
              onClick={() =>
                !readOnly &&
                onSelectBox?.(
                  String(selectedBoxId) === String(box.id) ? null : box.id,
                )
              }
              className={`border rounded-lg p-2 ${readOnly ? "" : "cursor-pointer"} ${
                String(selectedBoxId) === String(box.id)
                  ? "border-blue-300 bg-blue-50"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1 gap-2">
                  {/* Nút mở color picker để đổi màu box. */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      className={`w-4 h-4 rounded border transition-transform ${
                        readOnly ? "cursor-not-allowed" : "cursor-pointer hover:scale-110"
                      }`}
                      style={{ backgroundColor: boxColor }}
                      title={readOnly ? "" : "Click to change color"}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!readOnly) colorInputRefs.current[box.id]?.click();
                      }}
                    />
                    <input
                      ref={(el) => (colorInputRefs.current[box.id] = el)}
                      type="color"
                      value={boxColor}
                      onClick={(event) => event.stopPropagation()}
                      onChange={(e) =>
                        !readOnly && handleColorChange(box.id, e.target.value)
                      }
                      className="absolute inset-0 opacity-0 w-0 h-0 pointer-events-none"
                      tabIndex={-1}
                      disabled={readOnly}
                    />
                  </div>

                  {/* Ô nhập để đổi tên box. */}
                  <input
                    type="text"
                    value={box.name ?? `Box ${index + 1}`}
                    onFocus={() =>
                      handleNameFocus(box.id, box.name, `Box ${index + 1}`)
                    }
                    onChange={(e) =>
                      !readOnly && handleBoxRename(box.id, e.target.value)
                    }
                    onBlur={() =>
                      handleNameBlur(box.id, box.name, `Box ${index + 1}`)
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
                  x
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
