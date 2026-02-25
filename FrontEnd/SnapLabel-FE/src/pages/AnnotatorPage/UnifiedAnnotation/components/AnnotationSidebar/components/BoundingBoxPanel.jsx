import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { setBoundingBoxes } from "../../../../../../feature/annotator/annotatorSlice";
import { useBoundingBoxSync } from "../../../../../../hooks/useBoundingBoxSync";

const BoundingBoxPanel = ({
  currentItem,
  boundingBoxes,
  onDeleteBox,
  labelSchema,
}) => {
  const dispatch = useDispatch();

  // Get color function from the hook
  const { getBoxColor } = useBoundingBoxSync(
    null, // fabricCanvas not needed for just getting colors
    null, // imageRef not needed for just getting colors
    boundingBoxes,
    currentItem?.id,
    labelSchema,
    false,
  );

  const currentItemBoxes = boundingBoxes.filter(
    (box) => box.itemId === currentItem.id,
  );

  const handleBoxRename = (boxId, newName) => {
    const updatedBoxes = boundingBoxes.map((b) =>
      b.id === boxId ? { ...b, name: newName } : b,
    );
    dispatch(setBoundingBoxes(updatedBoxes));
  };

  return (
    <div>
      <h4 className="font-medium text-gray-700 mb-2">
        Danh sách khung ({currentItemBoxes.length})
      </h4>
      <div className="space-y-2">
        {currentItemBoxes.map((box, index) => {
          const boxColor = getBoxColor ? getBoxColor(box) : "#ef4444";

          return (
            <div
              key={box.id}
              className="border border-gray-200 rounded-lg p-2 hover:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1 gap-2">
                  {/* Color indicator */}
                  <div
                    className="w-4 h-4 rounded border shrink-0"
                    style={{ backgroundColor: boxColor }}
                    title={`Màu khung: ${boxColor}`}
                  ></div>

                  {/* Editable box name */}
                  <input
                    type="text"
                    value={box.name || `Box ${index + 1}`}
                    onChange={(e) => handleBoxRename(box.id, e.target.value)}
                    className="text-sm font-medium bg-transparent border-none outline-none hover:bg-white hover:border-gray-300 hover:border rounded px-1 py-0.5 flex-1 min-w-0"
                    placeholder={`Box ${index + 1}`}
                  />
                </div>

                {/* Delete button */}
                <button
                  onClick={() => onDeleteBox(box.id)}
                  className="text-red-500 hover:text-red-700 text-sm ml-2 px-2 py-1 shrink-0"
                  title="Xoá khung"
                >
                  ✕
                </button>
              </div>

              {/* Coordinates info */}
              <div className="text-xs text-gray-500 mt-1 ml-6">
                ({Math.round(box.x * 100)}%, {Math.round(box.y * 100)}%) - (
                {Math.round((box.x + box.width) * 100)}%,{" "}
                {Math.round((box.y + box.height) * 100)}%)
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BoundingBoxPanel;
