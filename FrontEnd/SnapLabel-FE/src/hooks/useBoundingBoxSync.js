import { useEffect, useCallback } from "react";
import { fabric } from "fabric";
import {
  hexToRgba,
  getBoxColor,
} from "../helper/boundingBoxHelper";
import {
  BOX_LABEL_TOP_OFFSET,
  imageRectToCanvasRect,
} from "../helper/annotationGeometryHelper";

// Hook đồng bộ danh sách bounding box vào Fabric canvas theo item hiện tại.
export const useBoundingBoxSync = (
  fabricCanvas,
  imageRef,
  boundingBoxes,
  currentItemId,
  labelSchema,
  readOnly = false,
  selectedBoxId = null,
) => {
  // Lọc các box thuộc item đang mở để tránh vẽ lẫn dữ liệu item khác.
  const getCurrentItemBoxes = useCallback(() => {
    if (!boundingBoxes || !currentItemId) return [];
    return boundingBoxes.filter((box) => box.itemId === currentItemId);
  }, [boundingBoxes, currentItemId]);

  // Đồng bộ toàn bộ box lên canvas: xóa lớp cũ -> vẽ box/label mới -> khôi phục trạng thái chọn.
  const syncBoundingBoxes = useCallback(() => {
    if (!fabricCanvas || !imageRef) return;

    try {
      const currentItemBoxes = getCurrentItemBoxes();

      const objectsToRemove = [];
      fabricCanvas.getObjects().forEach((obj) => {
        if (
          obj &&
          ((obj.type === "rect" && obj.boundingBoxId) ||
            (obj.type === "text" && obj.boundingBoxId))
        ) {
          objectsToRemove.push(obj);
        }
      });

      objectsToRemove.forEach((obj) => {
        try {
          fabricCanvas.remove(obj);
        } catch {
          // Bỏ qua lỗi khi object đã stale hoặc đã bị remove trước đó.
        }
      });

      currentItemBoxes.forEach((box) => {
        try {
          const boxColor = getBoxColor(box, labelSchema);
          const isSelectedForResize =
            !readOnly &&
            selectedBoxId !== null &&
            String(selectedBoxId) === String(box.id);
          const allowBoxInteraction = isSelectedForResize;

          // Luồng render ngược với luồng lưu: từ pixel ảnh gốc sang tọa độ canvas.
          const { left, top, width, height } = imageRectToCanvasRect(
            box,
            imageRef,
          );

          const rect = new fabric.Rect({
            left,
            top,
            width,
            height,
            fill: hexToRgba(boxColor, 0.15),
            stroke: boxColor,
            strokeWidth: 2,
            strokeDashArray: [5, 5],
            selectable: allowBoxInteraction,
            evented: allowBoxInteraction,
            lockMovementX: !allowBoxInteraction,
            lockMovementY: !allowBoxInteraction,
            lockScalingX: !allowBoxInteraction,
            lockScalingY: !allowBoxInteraction,
            lockRotation: true,
            hasControls: allowBoxInteraction,
            cornerColor: boxColor,
            cornerSize: 8,
            transparentCorners: false,
            boundingBoxId: box.id,
          });

          if (
            allowBoxInteraction &&
            typeof rect.setControlsVisibility === "function"
          ) {
            // Giữ các handle cạnh để user resize theo ngang/dọc.
            rect.setControlsVisibility({
              mt: true,
              mb: true,
              ml: true,
              mr: true,
              mtr: false,
            });
          }

          fabricCanvas.add(rect);

          const boxName =
            box.name ||
            `Box ${getCurrentItemBoxes().findIndex((b) => b.id === box.id) + 1}`;
          const text = new fabric.Text(boxName, {
            left,
            top: top - BOX_LABEL_TOP_OFFSET,
            fontSize: 12,
            fill: "#FFFFFF",
            backgroundColor: boxColor,
            selectable: false,
            evented: false,
            boundingBoxId: box.id,
            isBoxLabel: true,
          });

          fabricCanvas.add(text);
        } catch {
          // Bỏ qua box lỗi dữ liệu để không làm hỏng toàn bộ lần render.
        }
      });

      if (!readOnly && selectedBoxId !== null) {
        const activeRect = fabricCanvas
          .getObjects()
          .find(
            (obj) =>
              obj.type === "rect" &&
              String(obj.boundingBoxId) === String(selectedBoxId),
          );
        if (activeRect) {
          fabricCanvas.setActiveObject(activeRect);
        } else {
          fabricCanvas.discardActiveObject();
        }
      } else {
        fabricCanvas.discardActiveObject();
      }

      fabricCanvas.renderAll();
    } catch {
      // Bỏ qua lỗi sync tạm thời; effect kế tiếp sẽ thử đồng bộ lại.
    }
  }, [
    fabricCanvas,
    imageRef,
    getCurrentItemBoxes,
    labelSchema,
    readOnly,
    selectedBoxId,
  ]);

  useEffect(() => {
    syncBoundingBoxes();
  }, [syncBoundingBoxes]);
};
