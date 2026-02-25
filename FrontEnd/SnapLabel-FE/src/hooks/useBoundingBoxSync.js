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
        } catch (e) {}
      });

      // Add current item boxes
      currentItemBoxes.forEach((box) => {
        try {
          const boxColor = getBoxColor(box, labelSchema);

          const { width: imgWidth, height: imgHeight, scale } = imageRef;

          // Convert relative to canvas coordinates
          const left = box.x * imgWidth * scale;
          const top = box.y * imgHeight * scale;
          const width = box.width * imgWidth * scale;
          const height = box.height * imgHeight * scale;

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
            selectable: !isDrawing,
            evented: !isDrawing,
            cornerColor: boxColor,
            cornerSize: 8,
            transparentCorners: false,
            boundingBoxId: box.id,
          });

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
        } catch (error) {}
      });

      fabricCanvas.renderAll();
    } catch (error) {}
  }, [fabricCanvas, imageRef, getCurrentItemBoxes, labelSchema, isDrawing]);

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
