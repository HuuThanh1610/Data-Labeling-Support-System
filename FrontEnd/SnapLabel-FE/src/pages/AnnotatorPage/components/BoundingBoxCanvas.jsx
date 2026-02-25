import React, { useState, useRef, useEffect } from "react";
import { fabric } from "fabric";

/**
 * BoundingBoxCanvas - Enhanced canvas component using Fabric.js
 *
 * Features:
 * - ✅ Fabric.js overlay system (no more manual canvas drawing!)
 * - ✅ Automatic coordinate tracking and management
 * - ✅ Built-in selection, dragging, resizing
 * - ✅ Proper coordinate reset when switching items
 * - ✅ Zoom/pan controls with easy reset
 * - ✅ Event handling for drawing and selection modes
 *
 * Coordinates:
 * - Stored as relative values (0-1) for scale independence
 * - Automatically converted between canvas and relative coordinates
 * - Preserved when zooming/panning
 * - Reset properly when loading new items
 */
const BoundingBoxCanvas = ({
  imageUrl,
  boundingBoxes = [],
  currentItemId,
  selectedBoxId,
  onBoxesChange = () => {},
  onBoxSelect = () => {},
  labelSchema = [],
  isDrawing = false,
  onDrawingChange = () => {},
}) => {
  console.log("🎯 BoundingBoxCanvas component received props:");
  console.log("🎯 boundingBoxes prop:", boundingBoxes);
  console.log("🎯 boundingBoxes length:", (boundingBoxes || []).length);
  console.log("🎯 currentItemId:", currentItemId);

  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const imageRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  // Helper function to get current item boxes
  const getCurrentItemBoxes = () => {
    return (boundingBoxes || []).filter((box) => box.itemId === currentItemId);
  };

  // Initialize Fabric canvas
  useEffect(() => {
    if (canvasRef.current && !fabricCanvasRef.current) {
      const canvas = new fabric.Canvas(canvasRef.current, {
        selection: false, // Always false during drawing mode
        hoverCursor: "crosshair",
        moveCursor: "crosshair",
        defaultCursor: "crosshair",
      });

      // Make canvas focusable for keyboard events
      canvas.upperCanvasEl.setAttribute("tabindex", "0");
      canvas.upperCanvasEl.focus();

      fabricCanvasRef.current = canvas;
      console.log("Canvas initialized in drawing mode");

      // Load image
      if (imageUrl) {
        fabric.Image.fromURL(imageUrl, (img) => {
          // Scale image to fit canvas while maintaining aspect ratio
          const canvasWidth = 800;
          const canvasHeight = 600;

          const scale = Math.min(
            canvasWidth / img.width,
            canvasHeight / img.height,
          );
          const scaledWidth = img.width * scale;
          const scaledHeight = img.height * scale;

          canvas.setDimensions({
            width: scaledWidth,
            height: scaledHeight,
          });

          img.set({
            left: 0,
            top: 0,
            scaleX: scale,
            scaleY: scale,
            selectable: false,
            evented: false,
          });

          canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
          imageRef.current = { width: img.width, height: img.height, scale };
          setIsReady(true);
        });
      }

      // Event handlers for point-based drawing
      let drawingPoints = [];
      let previewLine = null;
      let pointIndicators = [];

      const addDrawingPoint = (pointer) => {
        console.log(
          "addDrawingPoint called with:",
          pointer,
          "current points:",
          drawingPoints.length,
        );
        drawingPoints.push(pointer);

        // Add point indicator
        const pointIndicator = new fabric.Circle({
          left: pointer.x - 4,
          top: pointer.y - 4,
          radius: 4,
          fill: "#ef4444",
          stroke: "#ffffff",
          strokeWidth: 2,
          selectable: false,
          evented: false,
          isDrawingPoint: true,
        });

        pointIndicators.push(pointIndicator);
        canvas.add(pointIndicator);

        // Update preview line
        updatePreviewLine();
        canvas.renderAll();
        console.log("Point added, total points:", drawingPoints.length);
      };

      const updatePreviewLine = () => {
        if (previewLine) {
          canvas.remove(previewLine);
        }

        if (drawingPoints.length >= 2) {
          const points = [];
          drawingPoints.forEach((point) => {
            points.push(point.x, point.y);
          });

          // Close the shape if we have enough points
          if (drawingPoints.length >= 3) {
            points.push(drawingPoints[0].x, drawingPoints[0].y);
          }

          previewLine = new fabric.Polyline(
            drawingPoints.map((p) => ({ x: p.x, y: p.y })),
            {
              fill: "transparent",
              stroke: "#ef4444",
              strokeWidth: 2,
              strokeDashArray: [5, 5],
              selectable: false,
              evented: false,
              isPreviewLine: true,
            },
          );

          canvas.add(previewLine);
        }
      };

      const completeDrawing = () => {
        console.log(
          "completeDrawing called, drawingPoints:",
          drawingPoints.length,
        );
        if (drawingPoints.length >= 3) {
          // Calculate bounding rectangle
          const minX = Math.min(...drawingPoints.map((p) => p.x));
          const maxX = Math.max(...drawingPoints.map((p) => p.x));
          const minY = Math.min(...drawingPoints.map((p) => p.y));
          const maxY = Math.max(...drawingPoints.map((p) => p.y));

          const width = maxX - minX;
          const height = maxY - minY;

          console.log("Creating bounding box:", { minX, minY, width, height });

          if (width > 10 && height > 10) {
            // Clear drawing indicators but maintain drawing mode
            pointIndicators.forEach((indicator) => canvas.remove(indicator));
            if (previewLine) {
              canvas.remove(previewLine);
            }
            pointIndicators.length = 0;
            drawingPoints.length = 0;
            previewLine = null;
            canvas.renderAll();

            console.log("✅ Box created, staying in drawing mode for next box");

            // Create bounding box and stay in drawing mode
            createBoundingBox(minX, minY, width, height);
          }
        } else {
          clearDrawing();
        }
      };

      const clearDrawing = () => {
        // Remove all drawing indicators
        pointIndicators.forEach((indicator) => canvas.remove(indicator));
        if (previewLine) {
          canvas.remove(previewLine);
        }

        drawingPoints = [];
        pointIndicators = [];
        previewLine = null;
        canvas.renderAll();
      };

      canvas.on("mouse:down", (options) => {
        const pointer = canvas.getPointer(options.e);
        console.log("🖱️ Mouse click at:", pointer);
        addDrawingPoint(pointer);
      });

      // Keyboard event handlers - simplified for drawing mode only
      const handleKeyDown = (e) => {
        console.log("Key pressed:", e.key, "Drawing mode:", isDrawing);
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          console.log("⚡ Completing current box...");
          completeDrawing();
        } else if (e.key === "Escape") {
          e.preventDefault();
          console.log("❌ Canceling current drawing...");
          clearDrawing();
        }
      };

      // Add keyboard listener
      document.addEventListener("keydown", handleKeyDown);

      // Cleanup function
      canvas.on("before:destroy", () => {
        document.removeEventListener("keydown", handleKeyDown);
      });

      canvas.on("selection:created", (e) => {
        const activeObject = e.selected[0];
        if (activeObject && activeObject.boundingBoxId) {
          onBoxSelect(activeObject.boundingBoxId);
        }
      });

      canvas.on("selection:updated", (e) => {
        const activeObject = e.selected[0];
        if (activeObject && activeObject.boundingBoxId) {
          onBoxSelect(activeObject.boundingBoxId);
        }
      });

      canvas.on("selection:cleared", () => {
        onBoxSelect(null);
      });

      canvas.on("object:modified", (e) => {
        const obj = e.target;
        if (obj && obj.boundingBoxId) {
          updateBoundingBoxCoordinates(obj);
        }
      });

      return () => {
        canvas.dispose();
      };
    }
  }, [imageUrl]);

  // Update canvas selection mode when drawing state changes
  useEffect(() => {
    if (fabricCanvasRef.current) {
      fabricCanvasRef.current.selection = !isDrawing;
      fabricCanvasRef.current.hoverCursor = isDrawing ? "crosshair" : "pointer";
      fabricCanvasRef.current.defaultCursor = isDrawing
        ? "crosshair"
        : "default";

      // Disable selection for all objects when drawing
      fabricCanvasRef.current.getObjects().forEach((obj) => {
        if (obj.type === "rect" && obj.boundingBoxId) {
          obj.selectable = !isDrawing;
          obj.evented = !isDrawing;
        }
      });

      fabricCanvasRef.current.renderAll();
    }
  }, [isDrawing]);

  // Sync bounding boxes with fabric objects
  useEffect(() => {
    console.log("useEffect triggered - boundingBoxes:", boundingBoxes);
    console.log("useEffect triggered - currentItemId:", currentItemId);
    if (fabricCanvasRef.current && isReady && imageRef.current) {
      syncBoundingBoxes();
    }
  }, [boundingBoxes, currentItemId, isReady]);

  // Highlight selected box
  useEffect(() => {
    if (fabricCanvasRef.current && isReady) {
      fabricCanvasRef.current.getObjects().forEach((obj) => {
        if (obj.type === "rect" && obj.boundingBoxId) {
          const isSelected = obj.boundingBoxId === selectedBoxId;
          obj.set({
            strokeWidth: isSelected ? 3 : 2,
            strokeDashArray: isSelected ? [] : [5, 5],
          });
        }
      });
      fabricCanvasRef.current.renderAll();
    }
  }, [selectedBoxId]);

  const createBoundingBox = (left, top, width, height) => {
    if (!imageRef.current) return;

    console.log("createBoundingBox called with:", { left, top, width, height });

    const { width: imgWidth, height: imgHeight, scale } = imageRef.current;

    // Convert canvas coordinates to relative coordinates (0-1)
    const relativeCoords = {
      x: left / scale / imgWidth,
      y: top / scale / imgHeight,
      width: width / scale / imgWidth,
      height: height / scale / imgHeight,
    };

    // Ensure coordinates are within bounds
    const boundedCoords = {
      x: Math.max(0, Math.min(1 - relativeCoords.width, relativeCoords.x)),
      y: Math.max(0, Math.min(1 - relativeCoords.height, relativeCoords.y)),
      width: Math.max(
        0.01,
        Math.min(1 - relativeCoords.x, relativeCoords.width),
      ),
      height: Math.max(
        0.01,
        Math.min(1 - relativeCoords.y, relativeCoords.height),
      ),
    };

    const newBox = {
      id: Date.now() + Math.random(), // Ensure unique ID
      ...boundedCoords,
      labelId: null,
      itemId: currentItemId,
      name: `Box ${getCurrentItemBoxes().length + 1}`,
    };

    console.log("=== Creating new bounding box ===");
    console.log("New box:", newBox);
    console.log("Received boundingBoxes prop:", boundingBoxes);
    console.log("boundingBoxes.length:", boundingBoxes.length);
    console.log("Current item boxes:", getCurrentItemBoxes());
    console.log("Current item boxes count:", getCurrentItemBoxes().length);

    const updatedBoxes = [...boundingBoxes, newBox];
    console.log("Updated full boxes array:", updatedBoxes);
    console.log(
      "Calling onBoxesChange with",
      updatedBoxes.length,
      "total boxes",
    );

    onBoxesChange(updatedBoxes);
    onBoxSelect(newBox.id);
  };

  const deleteBoundingBox = (boxId) => {
    const updatedBoxes = (boundingBoxes || []).filter(
      (box) => box.id !== boxId,
    );
    onBoxesChange(updatedBoxes);

    // Remove from canvas
    const canvas = fabricCanvasRef.current;
    if (canvas) {
      const objectsToRemove = canvas
        .getObjects()
        .filter((obj) => obj.boundingBoxId === boxId);
      objectsToRemove.forEach((obj) => canvas.remove(obj));
      canvas.renderAll();
    }
  };

  const updateBoundingBoxCoordinates = (fabricObj) => {
    if (!imageRef.current || !Array.isArray(boundingBoxes)) return;

    const { width: imgWidth, height: imgHeight, scale } = imageRef.current;

    // Get current object bounds
    const left = fabricObj.left;
    const top = fabricObj.top;
    const width = fabricObj.width * fabricObj.scaleX;
    const height = fabricObj.height * fabricObj.scaleY;

    // Convert to relative coordinates
    const relativeCoords = {
      x: left / scale / imgWidth,
      y: top / scale / imgHeight,
      width: width / scale / imgWidth,
      height: height / scale / imgHeight,
    };

    // Update bounding box data
    const updatedBoxes = boundingBoxes.map((box) =>
      box.id === fabricObj.boundingBoxId ? { ...box, ...relativeCoords } : box,
    );

    onBoxesChange(updatedBoxes);
  };

  const syncBoundingBoxes = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !imageRef.current) return;

    const currentItemBoxes = getCurrentItemBoxes();
    console.log("syncBoundingBoxes called with:", currentItemBoxes);

    // Remove existing bounding box objects and their labels
    const objectsToRemove = canvas
      .getObjects()
      .filter(
        (obj) =>
          (obj.type === "rect" && obj.boundingBoxId) ||
          (obj.type === "text" && obj.boundingBoxId),
      );
    objectsToRemove.forEach((obj) => canvas.remove(obj));

    console.log("Removed", objectsToRemove.length, "existing boxes");

    // Add current item bounding boxes
    currentItemBoxes.forEach((box) => {
      const label = Array.isArray(labelSchema)
        ? labelSchema.find((l) => l.id === box.labelId)
        : null;
      const { width: imgWidth, height: imgHeight, scale } = imageRef.current;

      // Convert relative coordinates to canvas coordinates
      const left = box.x * imgWidth * scale;
      const top = box.y * imgHeight * scale;
      const width = box.width * imgWidth * scale;
      const height = box.height * imgHeight * scale;

      const rect = new fabric.Rect({
        left,
        top,
        width,
        height,
        fill: "transparent",
        stroke: label?.color || "#ef4444",
        strokeWidth: 2,
        strokeDashArray: [5, 5],
        selectable: !isDrawing,
        evented: !isDrawing,
        cornerColor: "#ef4444",
        cornerSize: 8,
        transparentCorners: false,
        boundingBoxId: box.id,
      });

      canvas.add(rect);

      // Add box name text above the bounding box
      const boxName =
        box.name ||
        `Box ${boundingBoxes.findIndex((b) => b.id === box.id) + 1}`;
      const text = new fabric.Text(boxName, {
        left: left,
        top: top - 20,
        fontSize: 12,
        fill: "#FFFFFF",
        backgroundColor: label?.color || "#ef4444",
        selectable: false,
        evented: false,
        boundingBoxId: box.id,
        isBoxLabel: true,
      });

      canvas.add(text);
    });

    canvas.renderAll();
    console.log(
      "syncBoundingBoxes completed, rendered",
      getCurrentItemBoxes().length,
      "boxes for current item",
    );
  };

  const handleZoom = (delta) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    let zoom = canvas.getZoom();
    zoom *= 0.999 ** delta;

    if (zoom > 20) zoom = 20;
    if (zoom < 0.01) zoom = 0.01;

    canvas.zoomToPoint({ x: canvas.width / 2, y: canvas.height / 2 }, zoom);
  };

  const resetZoom = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.setZoom(1);
  };

  return (
    <div className="relative">
      <div className="absolute top-2 right-2 z-10 flex gap-2">
        <button
          onClick={() => handleZoom(-50)}
          className="px-2 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
        >
          +
        </button>
        <button
          onClick={() => handleZoom(50)}
          className="px-2 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
        >
          -
        </button>
        <button
          onClick={resetZoom}
          className="px-2 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
        >
          Reset
        </button>
      </div>

      <div className="relative overflow-hidden border border-slate-200 rounded-lg bg-slate-50">
        <canvas
          ref={canvasRef}
          className="block"
          style={{ maxWidth: "100%", height: "auto" }}
        />

        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-slate-500">Loading image...</div>
          </div>
        )}
      </div>

      <div className="mt-2 text-xs text-slate-500 text-center">
        {isDrawing
          ? "Click points to create polygon • Enter/Space to complete • Esc to cancel"
          : "Click box to select • Delete key to remove • Use zoom controls"}
      </div>
    </div>
  );
};

export default BoundingBoxCanvas;
