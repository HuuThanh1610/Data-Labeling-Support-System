import { useState, useCallback } from "react";
import { fabric } from "fabric";

export const useCanvasDrawing = (fabricCanvas, onBoxCreate) => {
  const [drawingPoints, setDrawingPoints] = useState([]);
  const [tempPolygon, setTempPolygon] = useState(null);

  // Add a drawing point
  const addDrawingPoint = useCallback(
    (pointer) => {
      if (!fabricCanvas) return;

      console.log("📍 Adding drawing point:", pointer);

      const newPoints = [...drawingPoints, pointer];
      setDrawingPoints(newPoints);

      // Remove previous temp polygon
      if (tempPolygon) {
        fabricCanvas.remove(tempPolygon);
      }

      // Draw temporary visual feedback
      if (newPoints.length >= 2) {
        const points = newPoints.flatMap((p) => [p.x, p.y]);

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
        setTempPolygon(polygon);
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

      // Auto-complete if we have 4 points (rectangle)
      if (newPoints.length === 4) {
        setTimeout(() => completeDrawing(), 100);
      }
    },
    [fabricCanvas, drawingPoints, tempPolygon],
  );

  // Complete the current drawing
  const completeDrawing = useCallback(() => {
    if (!fabricCanvas || drawingPoints.length < 3) {
      console.warn("⚠️ Need at least 3 points to complete drawing");
      return;
    }

    console.log("✅ Completing drawing with", drawingPoints.length, "points");

    try {
      // Calculate bounding box from points
      const xCoords = drawingPoints.map((p) => p.x);
      const yCoords = drawingPoints.map((p) => p.y);

      const left = Math.min(...xCoords);
      const top = Math.min(...yCoords);
      const right = Math.max(...xCoords);
      const bottom = Math.max(...yCoords);

      const width = right - left;
      const height = bottom - top;

      // Clear temporary drawing objects
      clearDrawing();

      // Create the bounding box
      if (onBoxCreate && width > 10 && height > 10) {
        onBoxCreate(left, top, width, height);
      }
    } catch (error) {
      console.error("❌ Error completing drawing:", error);
      clearDrawing();
    }
  }, [fabricCanvas, drawingPoints, onBoxCreate]);

  // Clear current drawing
  const clearDrawing = useCallback(() => {
    if (!fabricCanvas) return;

    console.log("🧹 Clearing drawing");

    // Remove temporary objects
    const objectsToRemove = fabricCanvas
      .getObjects()
      .filter((obj) => obj.isTemporary);
    objectsToRemove.forEach((obj) => fabricCanvas.remove(obj));

    if (tempPolygon) {
      fabricCanvas.remove(tempPolygon);
      setTempPolygon(null);
    }

    setDrawingPoints([]);
    fabricCanvas.renderAll();
  }, [fabricCanvas, tempPolygon]);

  return {
    drawingPoints,
    addDrawingPoint,
    completeDrawing,
    clearDrawing,
  };
};
