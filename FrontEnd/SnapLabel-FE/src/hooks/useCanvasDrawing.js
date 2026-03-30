import { useState, useRef, useCallback } from "react";
import { fabric } from "fabric";

export const useCanvasDrawing = (fabricCanvas, onBoxCreate) => {
  const [drawingPoints, setDrawingPoints] = useState([]);
  // Dùng ref thay state để tránh stale closure khi mouse:move chạy liên tục
  const tempPolygonRef = useRef(null);
  const tempLineRef = useRef(null);

  // Add a drawing point
  const addDrawingPoint = useCallback(
    (pointer) => {
      if (!fabricCanvas) return;

      const newPoints = [...drawingPoints, pointer];
      setDrawingPoints(newPoints);

      // Remove previous temp polygon
      if (tempPolygonRef.current) {
        fabricCanvas.remove(tempPolygonRef.current);
        tempPolygonRef.current = null;
      }

      // Remove preview line when a point is placed
      if (tempLineRef.current) {
        fabricCanvas.remove(tempLineRef.current);
        tempLineRef.current = null;
      }

      // Draw temporary visual feedback
      if (newPoints.length >= 2) {
        const polygon = new fabric.Polygon(
          newPoints.map((p) => ({ x: p.x, y: p.y })),
          {
            fill: "rgba(239, 68, 68, 0.1)",
            stroke: "#ef4444",
            strokeWidth: 2,
            strokeDashArray: [5, 5],
            selectable: false,
            evented: false,
            isTemporary: true,
          },
        );
        fabricCanvas.add(polygon);
        tempPolygonRef.current = polygon;
      }

      // Add point marker
      const circle = new fabric.Circle({
        left: pointer.x - 3,
        top: pointer.y - 3,
        radius: 3,
        fill: "#ef4444",
        selectable: false,
        evented: false,
        isTemporary: true,
      });
      fabricCanvas.add(circle);
      fabricCanvas.renderAll();

      // Auto-complete khi đủ 4 điểm — dùng newPoints trực tiếp, tránh stale closure
      if (newPoints.length === 4) {
        const xCoords = newPoints.map((p) => p.x);
        const yCoords = newPoints.map((p) => p.y);
        const left = Math.min(...xCoords);
        const top = Math.min(...yCoords);
        const right = Math.max(...xCoords);
        const bottom = Math.max(...yCoords);
        const bboxWidth = right - left;
        const bboxHeight = bottom - top;

        setTimeout(() => {
          const toRemove = fabricCanvas
            .getObjects()
            .filter((o) => o.isTemporary);
          toRemove.forEach((o) => fabricCanvas.remove(o));
          fabricCanvas.renderAll();
          setDrawingPoints([]);
          tempPolygonRef.current = null;
          tempLineRef.current = null;

          if (onBoxCreate && bboxWidth > 5 && bboxHeight > 5) {
            onBoxCreate(left, top, bboxWidth, bboxHeight);
          }
        }, 80);
      }
    },
    [fabricCanvas, drawingPoints, onBoxCreate],
  );

  // Preview line từ điểm cuối tới con trỏ — ref đảm bảo luôn xóa đúng line cũ
  const updatePreviewLine = useCallback(
    (pointer) => {
      if (!fabricCanvas || drawingPoints.length === 0) return;

      // Delete line cũ qua ref (không bao giờ stale)
      if (tempLineRef.current) {
        fabricCanvas.remove(tempLineRef.current);
        tempLineRef.current = null;
      }

      const lastPoint = drawingPoints[drawingPoints.length - 1];
      const line = new fabric.Line(
        [lastPoint.x, lastPoint.y, pointer.x, pointer.y],
        {
          stroke: "#ef4444",
          strokeWidth: 1.5,
          strokeDashArray: [4, 4],
          selectable: false,
          evented: false,
          isTemporary: true,
        },
      );
      fabricCanvas.add(line);
      tempLineRef.current = line;
      fabricCanvas.renderAll();
    },
    [fabricCanvas, drawingPoints],
  );

  // Complete the current drawing
  const completeDrawing = useCallback(() => {
    if (!fabricCanvas || drawingPoints.length < 3) return;
    try {
      const xCoords = drawingPoints.map((p) => p.x);
      const yCoords = drawingPoints.map((p) => p.y);
      const left = Math.min(...xCoords);
      const top = Math.min(...yCoords);
      const width = Math.max(...xCoords) - left;
      const height = Math.max(...yCoords) - top;
      clearDrawing();
      if (onBoxCreate && width > 10 && height > 10) {
        onBoxCreate(left, top, width, height);
      }
    } catch {
      clearDrawing();
    }
  }, [fabricCanvas, drawingPoints, onBoxCreate]);

  // Clear current drawing
  const clearDrawing = useCallback(() => {
    if (!fabricCanvas) return;
    const toRemove = fabricCanvas.getObjects().filter((o) => o.isTemporary);
    toRemove.forEach((o) => fabricCanvas.remove(o));
    tempPolygonRef.current = null;
    tempLineRef.current = null;
    setDrawingPoints([]);
    fabricCanvas.renderAll();
  }, [fabricCanvas]);

  return {
    drawingPoints,
    addDrawingPoint,
    updatePreviewLine,
    completeDrawing,
    clearDrawing,
  };
};
