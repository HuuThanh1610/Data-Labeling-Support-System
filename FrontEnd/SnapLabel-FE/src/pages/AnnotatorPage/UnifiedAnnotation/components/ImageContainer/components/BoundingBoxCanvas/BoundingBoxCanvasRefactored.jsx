import React, { useRef, useEffect, useCallback } from "react";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import { useCanvasDrawing } from "../../../../../../../hooks/useCanvasDrawing";
import { useBoundingBoxSync } from "../../../../../../../hooks/useBoundingBoxSync";
import DrawingControls from "./components/DrawingControls";

/**
 * BoundingBoxCanvas - Refactored canvas component
 *
 * Now uses separate hooks and components for:
 * - Canvas initialization and image loading
 * - Drawing logic and point management
 * - Bounding box synchronization
 * - UI controls and instructions
 */
const BoundingBoxCanvas = ({
  imageUrl,
  boundingBoxes = [],
  currentItemId,
  selectedBoxId = null,
  onBoxesChange = () => {},
  onBoxSelect = () => {},
  labelSchema = [],
  readOnly = false,
  isDrawing = false,
  containerWidth = 800,
  containerHeight = 600,
}) => {
  const canvasRef = useRef(null);

  // Initialize canvas and load image
  const {
    fabricCanvas,
    imageRef,
    isReady,
    handleZoom,
    resetZoom,
    isPanning,
    isSpacePressed,
  } = useCanvasInitialization(
    canvasRef,
    imageUrl,
    containerWidth,
    containerHeight,
  );

  // Zoom button handlers
  const handleZoomIn = useCallback(() => {
    handleZoom(50);
  }, [handleZoom]);

  const handleZoomOut = useCallback(() => {
    handleZoom(-50);
  }, [handleZoom]);

  // Handle bounding box creation
  const handleBoxCreate = useCallback(
    (left, top, width, height) => {
      if (!imageRef) return;

      const {
        width: imgWidth,
        height: imgHeight,
        scaleX: sX,
        scaleY: sY,
        scale,
      } = imageRef;
      const scaleX = sX ?? scale;
      const scaleY = sY ?? scale;

      // Convert canvas pixels → native image pixels (COCO format)
      const pixelCoords = {
        x: left / scaleX,
        y: top / scaleY,
        width: width / scaleX,
        height: height / scaleY,
      };

      // Ensure bounds within image dimensions
      const boundedCoords = {
        x: Math.max(0, Math.min(imgWidth - pixelCoords.width, pixelCoords.x)),
        y: Math.max(0, Math.min(imgHeight - pixelCoords.height, pixelCoords.y)),
        width: Math.max(
          1,
          Math.min(imgWidth - pixelCoords.x, pixelCoords.width),
        ),
        height: Math.max(
          1,
          Math.min(imgHeight - pixelCoords.y, pixelCoords.height),
        ),
      };

      const newBox = {
        id: Date.now() + Math.random(),
        ...boundedCoords,
        labelId: null,
        itemId: currentItemId,
        name: `Box ${(boundingBoxes || []).filter((b) => b.itemId === currentItemId).length + 1}`,
      };

      const updatedBoxes = [...boundingBoxes, newBox];
      onBoxesChange(updatedBoxes);
      onBoxSelect(newBox.id);
    },
    [imageRef, currentItemId, boundingBoxes, onBoxesChange, onBoxSelect],
  );

  const updateBoxFromCanvasObject = useCallback(
    (activeObject) => {
      if (!activeObject?.boundingBoxId || !imageRef) return;

      const {
        width: imgWidth,
        height: imgHeight,
        scaleX: sX,
        scaleY: sY,
        scale,
      } = imageRef;
      const scaleX = sX ?? scale ?? 1;
      const scaleY = sY ?? scale ?? 1;

      const canvasLeft = Number(activeObject.left ?? 0);
      const canvasTop = Number(activeObject.top ?? 0);
      const canvasWidth =
        Number(activeObject.width ?? 0) * Number(activeObject.scaleX ?? 1);
      const canvasHeight =
        Number(activeObject.height ?? 0) * Number(activeObject.scaleY ?? 1);

      const pixelCoords = {
        x: canvasLeft / scaleX,
        y: canvasTop / scaleY,
        width: canvasWidth / scaleX,
        height: canvasHeight / scaleY,
      };

      const boundedCoords = {
        x: Math.max(0, Math.min(imgWidth - pixelCoords.width, pixelCoords.x)),
        y: Math.max(0, Math.min(imgHeight - pixelCoords.height, pixelCoords.y)),
        width: Math.max(
          1,
          Math.min(imgWidth - Math.max(0, pixelCoords.x), pixelCoords.width),
        ),
        height: Math.max(
          1,
          Math.min(imgHeight - Math.max(0, pixelCoords.y), pixelCoords.height),
        ),
      };

      onBoxesChange(
        (boundingBoxes || []).map((box) =>
          String(box.id) === String(activeObject.boundingBoxId)
            ? { ...box, ...boundedCoords }
            : box,
        ),
      );
    },
    [imageRef, onBoxesChange, boundingBoxes],
  );

  // Drawing hooks - pass fabricCanvas directly, not as ref object
  const {
    drawingPoints,
    addDrawingPoint,
    updatePreviewLine,
    completeDrawing,
    clearDrawing,
  } = useCanvasDrawing(fabricCanvas, handleBoxCreate);

  // Bounding box sync hook - pass fabricCanvas directly
  useBoundingBoxSync(
    fabricCanvas,
    imageRef,
    boundingBoxes,
    currentItemId,
    labelSchema,
    isDrawing,
    readOnly,
    selectedBoxId,
  );

  // Setup canvas event listeners
  useEffect(() => {
    if (!fabricCanvas || !isReady) return;

    // Mouse events
    const handleMouseDown = (options) => {
      if (!isDrawing) return;
      // Don't draw when panning, using middle button, or Space is pressed
      if (isPanning || isSpacePressed || options.e.button === 1) return;
      if (!options.target?.boundingBoxId && selectedBoxId !== null) {
        onBoxSelect(null);
      }
      if (options.target?.boundingBoxId) return;

      const pointer = fabricCanvas.getPointer(options.e);
      addDrawingPoint(pointer);
    };

    const handleMouseMove = (options) => {
      if (!isDrawing) return;
      if (isPanning || isSpacePressed) return;
      if (options.target?.boundingBoxId) return;
      const pointer = fabricCanvas.getPointer(options.e);
      updatePreviewLine(pointer);
    };

    // Keyboard events
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        clearDrawing();
      }
    };

    // Selection events
    const handleSelectionCreated = (e) => {
      const activeObject = e.selected[0];
      if (activeObject && activeObject.boundingBoxId) {
        onBoxSelect(activeObject.boundingBoxId);
      }
    };

    const handleObjectMoving = (e) => {
      const activeObject = e.target;
      if (!activeObject?.boundingBoxId) return;
      const linkedText = fabricCanvas
        .getObjects()
        .find(
          (obj) =>
            obj.type === "text" &&
            String(obj.boundingBoxId) === String(activeObject.boundingBoxId),
        );
      if (!linkedText) return;

      linkedText.set({
        left: activeObject.left ?? linkedText.left,
        top: (activeObject.top ?? linkedText.top) - 20,
      });
      fabricCanvas.requestRenderAll();
    };

    const handleObjectModified = (e) => {
      if (readOnly) return;
      updateBoxFromCanvasObject(e.target);
    };

    /// Add listeners
    fabricCanvas.on("mouse:down", handleMouseDown);
    fabricCanvas.on("mouse:move", handleMouseMove);
    document.addEventListener("keydown", handleKeyDown);
    fabricCanvas.on("selection:created", handleSelectionCreated);
    fabricCanvas.on("selection:updated", handleSelectionCreated);
    fabricCanvas.on("object:moving", handleObjectMoving);
    fabricCanvas.on("object:modified", handleObjectModified);

    // Cleanup
    return () => {
      fabricCanvas.off("mouse:down", handleMouseDown);
      fabricCanvas.off("mouse:move", handleMouseMove);
      document.removeEventListener("keydown", handleKeyDown);
      fabricCanvas.off("selection:created", handleSelectionCreated);
      fabricCanvas.off("selection:updated", handleSelectionCreated);
      fabricCanvas.off("object:moving", handleObjectMoving);
      fabricCanvas.off("object:modified", handleObjectModified);
    };
  }, [
    fabricCanvas,
    isReady,
    readOnly,
    isDrawing,
    isPanning,
    isSpacePressed,
    selectedBoxId,
    addDrawingPoint,
    updatePreviewLine,
    completeDrawing,
    clearDrawing,
    onBoxSelect,
    drawingPoints,
    updateBoxFromCanvasObject,
  ]);

  return (
    <>
      <style>{`
        .canvas-container-no-scroll::-webkit-scrollbar {
          display: none;
        }
        .canvas-container-no-scroll canvas,
        .canvas-container-no-scroll .canvas-container {
          background: transparent !important;
        }
      `}</style>
      <div className="relative w-full h-full">
        <DrawingControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onResetZoom={resetZoom}
        />

        <div
          className="relative w-full h-full canvas-container-no-scroll"
          style={{
            overflow: "hidden",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          <canvas ref={canvasRef} className="block" />

          {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-slate-500">Loading image...</div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default BoundingBoxCanvas;
