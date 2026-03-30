import { useCallback, useEffect } from "react";
import { fabric } from "fabric";
import {
  getPolygonColor,
  hexToRgba,
} from "../helper/polygonHelper";

export const usePolygonSync = (
  fabricCanvas,
  imageRef,
  polygons,
  currentItemId,
  labelSchema,
  readOnly = false,
  selectedPolygonId = null,
  resolvePolygonLabelPosition = () => ({ x: 0, y: 0 }),
) => {
  const getCurrentItemPolygons = useCallback(() => {
    if (!polygons || !currentItemId) return [];
    return polygons.filter(
      (polygon) => String(polygon.itemId) === String(currentItemId),
    );
  }, [polygons, currentItemId]);

  const syncPolygons = useCallback(() => {
    if (!fabricCanvas || !imageRef) return;

    try {
      const objectsToRemove = fabricCanvas.getObjects().filter(
        (object) =>
          (object.type === "polygon" && object.polygonId) ||
          (object.type === "text" && object.polygonId) ||
          (object.type === "circle" && object.isPolygonVertexHandle),
      );
      objectsToRemove.forEach((object) => {
        try {
          fabricCanvas.remove(object);
        } catch {
          // Ignore stale canvas object remove errors.
        }
      });

      getCurrentItemPolygons().forEach((polygon, index) => {
        try {
          const color = getPolygonColor(polygon, labelSchema);
          const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
          const scaleY = imageRef.scaleY ?? imageRef.scale ?? 1;
          const offsetX = imageRef.offsetX ?? 0;
          const offsetY = imageRef.offsetY ?? 0;
          const canvasPoints = (polygon.points || []).map((point) => ({
            x: offsetX + Number(point.x || 0) * scaleX,
            y: offsetY + Number(point.y || 0) * scaleY,
          }));

          if (canvasPoints.length < 3) return;

          const isSelected =
            !readOnly &&
            selectedPolygonId !== null &&
            String(selectedPolygonId) === String(polygon.id);
          const polygonObject = new fabric.Polygon(canvasPoints, {
            fill: hexToRgba(color, isSelected ? 0.26 : 0.2),
            stroke: color,
            strokeWidth: isSelected ? 2.5 : 2,
            selectable: false,
            evented: false,
            lockMovementX: true,
            lockMovementY: true,
            lockScalingX: true,
            lockScalingY: true,
            lockRotation: true,
            hasControls: false,
            hoverCursor: "default",
            polygonId: polygon.id,
          });
          fabricCanvas.add(polygonObject);

          const polygonLabel = polygon.name || `Polygon ${index + 1}`;
          const labelPosition = resolvePolygonLabelPosition(
            canvasPoints,
            polygonLabel,
            imageRef,
          );
          const text = new fabric.Text(polygonLabel, {
            left: labelPosition.x,
            top: labelPosition.y,
            fontSize: 12,
            fill: "#FFFFFF",
            backgroundColor: color,
            selectable: false,
            evented: false,
            polygonId: polygon.id,
          });
          fabricCanvas.add(text);

          if (isSelected && !readOnly) {
            const vertexRadius = 5;
            canvasPoints.forEach((point, pointIndex) => {
              const vertexHandle = new fabric.Circle({
                left: point.x - vertexRadius,
                top: point.y - vertexRadius,
                radius: vertexRadius,
                fill: "#ffffff",
                stroke: color,
                strokeWidth: 2,
                selectable: true,
                evented: true,
                hasControls: false,
                hasBorders: false,
                lockScalingX: true,
                lockScalingY: true,
                lockRotation: true,
                hoverCursor: "grab",
                polygonId: polygon.id,
                pointIndex,
                isPolygonVertexHandle: true,
              });
              fabricCanvas.add(vertexHandle);
            });
          }
        } catch {
          // Ignore invalid polygon render errors for corrupted entries.
        }
      });

      fabricCanvas.discardActiveObject();
      fabricCanvas.requestRenderAll();
    } catch {
      // Ignore canvas sync errors and retry on next effect run.
    }
  }, [
    fabricCanvas,
    getCurrentItemPolygons,
    imageRef,
    labelSchema,
    readOnly,
    resolvePolygonLabelPosition,
    selectedPolygonId,
  ]);

  useEffect(() => {
    syncPolygons();
  }, [syncPolygons]);
};
