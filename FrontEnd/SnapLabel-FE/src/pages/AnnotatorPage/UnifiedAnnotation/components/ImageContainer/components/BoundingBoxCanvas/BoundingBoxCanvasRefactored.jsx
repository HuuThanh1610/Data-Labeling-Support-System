import React, { useRef, useEffect, useCallback } from "react";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import { useCanvasDrawing } from "../../../../../../../hooks/useCanvasDrawing";
import { useBoundingBoxSync } from "../../../../../../../hooks/useBoundingBoxSync";
import { BOX_COLORS } from "../../../../../../../helper/boundingBoxHelper";
import DrawingControls from "./components/DrawingControls";

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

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
  defaultLabelId = null,
  defaultLabelName = "",
}) => {
  const canvasRef = useRef(null);

  // Initialize canvas and load image
  const {
    fabricCanvas,
    imageRef,
    isReady,
    resetZoom,
    isPanning,
    isSpacePressed,
  } = useCanvasInitialization(
    canvasRef,
    imageUrl,
    containerWidth,
    containerHeight,
  );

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
        offsetX = 0,
        offsetY = 0,
      } = imageRef;
      const scaleX = sX ?? scale;
      const scaleY = sY ?? scale;

      const pixelCoords = {
        x: (left - offsetX) / scaleX,
        y: (top - offsetY) / scaleY,
        width: width / scaleX,
        height: height / scaleY,
      };

      const boundedX = clampValue(pixelCoords.x, 0, imgWidth - 1);
      const boundedY = clampValue(pixelCoords.y, 0, imgHeight - 1);
      const boundedCoords = {
        x: boundedX,
        y: boundedY,
        width: clampValue(pixelCoords.width, 1, imgWidth - boundedX),
        height: clampValue(pixelCoords.height, 1, imgHeight - boundedY),
      };
      const currentItemBoxes = (boundingBoxes || []).filter(
        (b) => b.itemId === currentItemId,
      );
      const fallbackName = `Box ${currentItemBoxes.length + 1}`;
      const usedColors = new Set(
        currentItemBoxes
          .map((b) => String(b.color || "").trim().toLowerCase())
          .filter(Boolean),
      );

      let boxColor = BOX_COLORS.find(
        (color) => !usedColors.has(color.toLowerCase()),
      );

      if (!boxColor) {
        for (let i = 0; i < 40; i += 1) {
          const randomColor = `#${Math.floor(Math.random() * 0xffffff)
            .toString(16)
            .padStart(6, "0")
            .toUpperCase()}`;
          if (!usedColors.has(randomColor.toLowerCase())) {
            boxColor = randomColor;
            break;
          }
        }
      }

      if (!boxColor) {
        boxColor = BOX_COLORS[0];
      }

      const newBox = {
        id: Date.now() + Math.random(),
        ...boundedCoords,
        labelId: defaultLabelId ?? null,
        itemId: currentItemId,
        color: boxColor,
        name:
          defaultLabelName?.trim() || fallbackName,
      };

      const updatedBoxes = [...boundingBoxes, newBox];
      onBoxesChange(updatedBoxes);
      onBoxSelect(newBox.id);
    },
    [
      imageRef,
      currentItemId,
      boundingBoxes,
      onBoxesChange,
      onBoxSelect,
      defaultLabelId,
      defaultLabelName,
    ],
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
        offsetX = 0,
        offsetY = 0,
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
        x: (canvasLeft - offsetX) / scaleX,
        y: (canvasTop - offsetY) / scaleY,
        width: canvasWidth / scaleX,
        height: canvasHeight / scaleY,
      };

      const boundedX = clampValue(pixelCoords.x, 0, imgWidth - 1);
      const boundedY = clampValue(pixelCoords.y, 0, imgHeight - 1);
      const boundedCoords = {
        x: boundedX,
        y: boundedY,
        width: clampValue(pixelCoords.width, 1, imgWidth - boundedX),
        height: clampValue(pixelCoords.height, 1, imgHeight - boundedY),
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

  const getImageBounds = useCallback(() => {
    if (!imageRef) return null;
    const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
    const scaleY = imageRef.scaleY ?? imageRef.scale ?? 1;
    const offsetX = imageRef.offsetX ?? 0;
    const offsetY = imageRef.offsetY ?? 0;
    const width = (imageRef.width ?? 0) * scaleX;
    const height = (imageRef.height ?? 0) * scaleY;

    return {
      left: offsetX,
      top: offsetY,
      right: offsetX + width,
      bottom: offsetY + height,
    };
  }, [imageRef]);

  const isPointerInsideImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return false;

      return (
        pointer.x >= bounds.left &&
        pointer.x <= bounds.right &&
        pointer.y >= bounds.top &&
        pointer.y <= bounds.bottom
      );
    },
    [getImageBounds],
  );

  const clampPointerToImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return pointer;

      return {
        x: clampValue(pointer.x, bounds.left, bounds.right),
        y: clampValue(pointer.y, bounds.top, bounds.bottom),
      };
    },
    [getImageBounds],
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
      if (!isPointerInsideImageBounds(pointer)) return;
      addDrawingPoint(clampPointerToImageBounds(pointer));
    };

    const handleMouseMove = (options) => {
      if (!isDrawing) return;
      if (isPanning || isSpacePressed) return;
      if (options.target?.boundingBoxId) return;
      const pointer = fabricCanvas.getPointer(options.e);
      updatePreviewLine(clampPointerToImageBounds(pointer));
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
    isPointerInsideImageBounds,
    clampPointerToImageBounds,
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
        <DrawingControls onResetZoom={resetZoom} />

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


