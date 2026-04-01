import { useCallback, useEffect } from "react";
import { fabric } from "fabric";
import {
  getPolygonColor,
  hexToRgba,
} from "../helper/polygonHelper";
import { imagePointToCanvasPoint } from "../helper/annotationGeometryHelper";

// Hook đồng bộ danh sách polygon vào Fabric canvas theo item hiện tại.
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
  // Lọc polygon theo đúng item hiện tại để canvas chỉ render phần đang thao tác.
  const getCurrentItemPolygons = useCallback(() => {
    if (!polygons || !currentItemId) return [];
    return polygons.filter(
      (polygon) => String(polygon.itemId) === String(currentItemId),
    );
  }, [polygons, currentItemId]);

  // Đồng bộ polygon lên canvas: dọn lớp cũ, vẽ lại polygon/label, thêm vertex handle khi đang chọn.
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
          // Bỏ qua lỗi khi object cũ đã bị xóa ở vòng render khác.
        }
      });

      getCurrentItemPolygons().forEach((polygon, index) => {
        try {
          const color = getPolygonColor(polygon, labelSchema);
          const canvasPoints = (polygon.points || []).map((point) =>
            imagePointToCanvasPoint(point, imageRef),
          );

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
          // Bỏ qua polygon lỗi dữ liệu để không ngắt toàn bộ luồng render.
        }
      });

      fabricCanvas.discardActiveObject();
      fabricCanvas.requestRenderAll();
    } catch {
      // Bỏ qua lỗi sync tạm thời; effect kế tiếp sẽ đồng bộ lại.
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
