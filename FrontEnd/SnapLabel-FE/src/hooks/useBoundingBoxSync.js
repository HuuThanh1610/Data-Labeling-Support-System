import { useEffect, useCallback } from "react";
import { fabric } from "fabric";
import {
  hexToRgba,
  findLabelById,
  getBoxColor,
} from "../helper/boundingBoxHelper";

export const useBoundingBoxSync = (
  fabricCanvas,
  imageRef,
  boundingBoxes,
  currentItemId,
  labelSchema,
  isDrawing,
  readOnly = false,
  selectedBoxId = null,
) => {
  const getCurrentItemBoxes = useCallback(() => {
    if (!boundingBoxes || !currentItemId) return [];
    return boundingBoxes.filter((box) => box.itemId === currentItemId);
  }, [boundingBoxes, currentItemId]);

  const syncBoundingBoxes = useCallback(() => {
    if (!fabricCanvas || !imageRef) return;

    try {
      const currentItemBoxes = getCurrentItemBoxes();

      // Remove existing boxes and labels safely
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
          // Ignore stale canvas object remove errors.
        }
      });

      // Add current item boxes
      currentItemBoxes.forEach((box) => {
        try {
          const boxColor = getBoxColor(box, labelSchema);
          const isSelectedForResize =
            !readOnly &&
            selectedBoxId !== null &&
            String(selectedBoxId) === String(box.id);
          const allowBoxInteraction = isSelectedForResize;

          const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
          const scaleY = imageRef.scaleY ?? imageRef.scale ?? 1;

          // Convert native image pixels (COCO) → canvas pixels
          const left = box.x * scaleX;
          const top = box.y * scaleY;
          const width = box.width * scaleX;
          const height = box.height * scaleY;

          // Create rectangle with colored overlay
          const rect = new fabric.Rect({
            left,
            top,
            width,
            height,
            fill: hexToRgba(boxColor, 0.15), // Semi-transparent fill with box color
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
          if (allowBoxInteraction && typeof rect.setControlsVisibility === "function") {
            rect.setControlsVisibility({
              mt: false,
              mb: false,
              ml: false,
              mr: false,
              mtr: false,
            });
          }

          fabricCanvas.add(rect);

          // Add label text
          const boxName =
            box.name ||
            `Box ${getCurrentItemBoxes().findIndex((b) => b.id === box.id) + 1}`;
          const text = new fabric.Text(boxName, {
            left: left,
            top: top - 20,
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
          // Ignore invalid box render errors for corrupted entries.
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
      // Ignore canvas sync errors and retry on next effect run.
    }
  }, [
    fabricCanvas,
    imageRef,
    getCurrentItemBoxes,
    labelSchema,
    isDrawing,
    readOnly,
    selectedBoxId,
  ]);

  // Auto-sync when dependencies change - with safety checks
  useEffect(() => {
    if (!fabricCanvas || !imageRef) return;

    syncBoundingBoxes();
  }, [syncBoundingBoxes]);

  return {
    syncBoundingBoxes,
    getCurrentItemBoxes,
    findLabelById: (id) => findLabelById(id, labelSchema),
    getBoxColor: (box) => getBoxColor(box, labelSchema),
  };
};
