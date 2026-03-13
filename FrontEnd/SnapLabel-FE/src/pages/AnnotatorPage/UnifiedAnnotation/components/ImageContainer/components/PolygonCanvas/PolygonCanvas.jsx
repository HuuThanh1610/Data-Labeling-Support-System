import React, { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import {
  BOX_COLORS,
  getBoxColor,
  hexToRgba,
} from "../../../../../../../helper/boundingBoxHelper";
import DrawingControls from "../BoundingBoxCanvas/components/DrawingControls";

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot((a?.x || 0) - (b?.x || 0), (a?.y || 0) - (b?.y || 0));
const POLYGON_LABEL_TOP_OFFSET = 19;
const POLYGON_LABEL_BOTTOM_OFFSET = 5;

const resolvePolygonLabelPosition = (
  canvasPoints,
  labelText,
  imageRef,
) => {
  if (!Array.isArray(canvasPoints) || canvasPoints.length === 0 || !imageRef) {
    return { x: 0, y: 0 };
  }

  const topMostPoint = canvasPoints.reduce((currentTop, point) =>
    point.y < currentTop.y ? point : currentTop,
  canvasPoints[0]);
  const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
  const offsetX = imageRef.offsetX ?? 0;
  const offsetY = imageRef.offsetY ?? 0;
  const renderedWidth = (imageRef.width ?? 0) * scaleX;
  const estimatedLabelWidth = Math.max(48, String(labelText || "").length * 7 + 10);
  const maxLabelX = Math.max(offsetX, offsetX + renderedWidth - estimatedLabelWidth);
  const x = clampValue(topMostPoint.x, offsetX, maxLabelX);
  const y =
    topMostPoint.y - POLYGON_LABEL_TOP_OFFSET < offsetY
      ? topMostPoint.y + POLYGON_LABEL_BOTTOM_OFFSET
      : topMostPoint.y - POLYGON_LABEL_TOP_OFFSET;

  return { x, y };
};

const PolygonCanvas = ({
  imageUrl,
  polygons = [],
  currentItemId,
  selectedPolygonId = null,
  onPolygonsChange = () => {},
  onPolygonSelect = () => {},
  labelSchema = [],
  readOnly = false,
  isDrawing = false,
  containerWidth = 800,
  containerHeight = 600,
  defaultLabelId = null,
  defaultLabelName = "",
}) => {
  const canvasRef = useRef(null);
  const drawingPointsRef = useRef([]);
  const polygonsRef = useRef(polygons);
  const [drawingPoints, setDrawingPoints] = useState([]);
  const [previewPointer, setPreviewPointer] = useState(null);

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

  const getCurrentItemPolygons = useCallback(
    () =>
      (polygons || []).filter(
        (polygon) => String(polygon.itemId) === String(currentItemId),
      ),
    [polygons, currentItemId],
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

  const clearTemporaryDrawing = useCallback(() => {
    if (!fabricCanvas) return;
    fabricCanvas
      .getObjects()
      .filter((object) => object.isTemporary)
      .forEach((object) => {
        fabricCanvas.remove(object);
      });
    fabricCanvas.requestRenderAll();
  }, [fabricCanvas]);

  const renderTemporaryDrawing = useCallback(
    (points, pointer) => {
      if (!fabricCanvas) return;
      clearTemporaryDrawing();

      points.forEach((point) => {
        const marker = new fabric.Circle({
          left: point.x - 3,
          top: point.y - 3,
          radius: 3,
          fill: "#ef4444",
          selectable: false,
          evented: false,
          isTemporary: true,
        });
        fabricCanvas.add(marker);
      });

      if (points.length >= 2) {
        const previewPolygon = new fabric.Polyline(points, {
          fill: points.length >= 3 ? "rgba(16, 185, 129, 0.15)" : "transparent",
          stroke: "#10b981",
          strokeWidth: 2,
          strokeDashArray: [6, 4],
          selectable: false,
          evented: false,
          isTemporary: true,
        });
        fabricCanvas.add(previewPolygon);
      }

      if (pointer && points.length > 0) {
        const lastPoint = points[points.length - 1];
        const previewLine = new fabric.Line(
          [lastPoint.x, lastPoint.y, pointer.x, pointer.y],
          {
            stroke: "#10b981",
            strokeWidth: 1.5,
            strokeDashArray: [4, 4],
            selectable: false,
            evented: false,
            isTemporary: true,
          },
        );
        fabricCanvas.add(previewLine);
      }

      fabricCanvas.requestRenderAll();
    },
    [clearTemporaryDrawing, fabricCanvas],
  );

  const clearDrawingState = useCallback(() => {
    setDrawingPoints([]);
    drawingPointsRef.current = [];
    setPreviewPointer(null);
    clearTemporaryDrawing();
  }, [clearTemporaryDrawing]);

  const toImagePoint = useCallback(
    (canvasPoint) => {
      if (!imageRef) return { x: 0, y: 0 };
      const scaleX = imageRef.scaleX ?? imageRef.scale ?? 1;
      const scaleY = imageRef.scaleY ?? imageRef.scale ?? 1;
      const offsetX = imageRef.offsetX ?? 0;
      const offsetY = imageRef.offsetY ?? 0;
      const maxX = Math.max(1, (imageRef.width ?? 1) - 1);
      const maxY = Math.max(1, (imageRef.height ?? 1) - 1);

      return {
        x: clampValue((canvasPoint.x - offsetX) / scaleX, 0, maxX),
        y: clampValue((canvasPoint.y - offsetY) / scaleY, 0, maxY),
      };
    },
    [imageRef],
  );

  const finalizePolygon = useCallback(
    (canvasPoints) => {
      if (!imageRef || !Array.isArray(canvasPoints) || canvasPoints.length < 3) {
        clearDrawingState();
        return;
      }

      const currentPolygons = getCurrentItemPolygons();
      const fallbackName = `Polygon ${currentPolygons.length + 1}`;
      const usedColors = new Set(
        currentPolygons
          .map((polygon) => String(polygon.color || "").trim().toLowerCase())
          .filter(Boolean),
      );

      let polygonColor = BOX_COLORS.find(
        (color) => !usedColors.has(color.toLowerCase()),
      );
      if (!polygonColor) {
        polygonColor = BOX_COLORS[0];
      }

      const imagePoints = canvasPoints.map(toImagePoint);
      const newPolygon = {
        id: Date.now() + Math.random(),
        itemId: currentItemId,
        points: imagePoints,
        labelId: defaultLabelId ?? null,
        name: defaultLabelName?.trim() || fallbackName,
        color: polygonColor,
      };

      onPolygonsChange([...(polygons || []), newPolygon]);
      onPolygonSelect(newPolygon.id);
      clearDrawingState();
    },
    [
      clearDrawingState,
      currentItemId,
      defaultLabelId,
      defaultLabelName,
      getCurrentItemPolygons,
      imageRef,
      onPolygonSelect,
      onPolygonsChange,
      polygons,
      toImagePoint,
    ],
  );

  const updatePolygonFromHandles = useCallback(
    (polygonId) => {
      if (!fabricCanvas || polygonId === null || polygonId === undefined) return;

      const handles = fabricCanvas
        .getObjects()
        .filter(
          (object) =>
            object?.isPolygonVertexHandle &&
            String(object.polygonId) === String(polygonId),
        )
        .sort((a, b) => Number(a.pointIndex ?? 0) - Number(b.pointIndex ?? 0));

      if (handles.length < 3) return;

      const imagePoints = handles.map((handle) => {
        const radius = Number(handle.radius ?? 0);
        const x = Number(handle.left ?? 0) + radius;
        const y = Number(handle.top ?? 0) + radius;
        return toImagePoint({ x, y });
      });

      onPolygonsChange(
        (polygonsRef.current || []).map((polygon) =>
          String(polygon.id) === String(polygonId)
            ? { ...polygon, points: imagePoints }
            : polygon,
        ),
      );
    },
    [fabricCanvas, onPolygonsChange, toImagePoint],
  );

  const updatePolygonPreviewFromHandles = useCallback(
    (polygonId) => {
      if (!fabricCanvas || polygonId === null || polygonId === undefined) return;

      const handles = fabricCanvas
        .getObjects()
        .filter(
          (object) =>
            object?.isPolygonVertexHandle &&
            String(object.polygonId) === String(polygonId),
        )
        .sort((a, b) => Number(a.pointIndex ?? 0) - Number(b.pointIndex ?? 0));
      if (handles.length < 3) return;

      const canvasPoints = handles.map((handle) => {
        const radius = Number(handle.radius ?? 0);
        return {
          x: Number(handle.left ?? 0) + radius,
          y: Number(handle.top ?? 0) + radius,
        };
      });

      const currentPolygon = fabricCanvas.getObjects().find(
        (object) =>
          object.type === "polygon" &&
          String(object.polygonId) === String(polygonId),
      );
      const linkedText = fabricCanvas.getObjects().find(
        (object) =>
          object.type === "text" &&
          String(object.polygonId) === String(polygonId),
      );
      const selectedPolygon = (polygonsRef.current || []).find(
        (polygon) => String(polygon.id) === String(polygonId),
      );
      const color =
        String(currentPolygon?.stroke || selectedPolygon?.color || "#10b981");

      if (currentPolygon) {
        fabricCanvas.remove(currentPolygon);
      }

      const previewPolygon = new fabric.Polygon(canvasPoints, {
        fill: hexToRgba(color, 0.26),
        stroke: color,
        strokeWidth: 2.5,
        selectable: false,
        evented: false,
        lockMovementX: true,
        lockMovementY: true,
        lockScalingX: true,
        lockScalingY: true,
        lockRotation: true,
        hasControls: false,
        hoverCursor: "default",
        polygonId,
      });
      fabricCanvas.add(previewPolygon);

      if (linkedText) {
        const nextLabel = String(linkedText.text || selectedPolygon?.name || "Polygon");
        const labelPosition = resolvePolygonLabelPosition(
          canvasPoints,
          nextLabel,
          imageRef,
        );
        linkedText.set({
          left: labelPosition.x,
          top: labelPosition.y,
          backgroundColor: color,
        });
        linkedText.setCoords();
        fabricCanvas.bringToFront(linkedText);
      }

      handles.forEach((handle) => {
        fabricCanvas.bringToFront(handle);
      });
      fabricCanvas.requestRenderAll();
    },
    [fabricCanvas, imageRef],
  );

  useEffect(() => {
    drawingPointsRef.current = drawingPoints;
  }, [drawingPoints]);

  useEffect(() => {
    polygonsRef.current = polygons;
  }, [polygons]);

  useEffect(() => {
    if (readOnly || selectedPolygonId === null || selectedPolygonId === undefined) {
      return undefined;
    }

    const handleOutsideMouseDown = (event) => {
      const canvasElement = canvasRef.current;
      const canvasContainer = canvasElement?.parentElement;
      if (!canvasContainer) return;
      if (canvasContainer.contains(event.target)) return;

      onPolygonSelect(null);
    };

    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [onPolygonSelect, readOnly, selectedPolygonId]);

  useEffect(() => {
    renderTemporaryDrawing(drawingPoints, previewPointer);
  }, [drawingPoints, previewPointer, renderTemporaryDrawing]);

  useEffect(() => {
    if (!fabricCanvas || !isReady || !imageRef) return;

    const objectsToRemove = fabricCanvas.getObjects().filter(
      (object) =>
        (object.type === "polygon" && object.polygonId) ||
        (object.type === "text" && object.polygonId) ||
        (object.type === "circle" && object.isPolygonVertexHandle),
    );
    objectsToRemove.forEach((object) => {
      fabricCanvas.remove(object);
    });

    getCurrentItemPolygons().forEach((polygon, index) => {
      const color = getBoxColor(polygon, labelSchema);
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
    });

    fabricCanvas.discardActiveObject();
    fabricCanvas.requestRenderAll();
  }, [
    fabricCanvas,
    getCurrentItemPolygons,
    imageRef,
    isReady,
    labelSchema,
    readOnly,
    selectedPolygonId,
  ]);

  useEffect(() => {
    if (!fabricCanvas || !isReady) return;

    const handleMouseDown = (options) => {
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed || options.e.button === 1) return;

      const targetPolygonId = options.target?.polygonId
        ? String(options.target.polygonId)
        : null;
      const isActiveTarget =
        targetPolygonId &&
        selectedPolygonId !== null &&
        String(selectedPolygonId) === targetPolygonId;

      // If selected polygon vertex is clicked, keep native drag behavior.
      if (isActiveTarget) return;

      // Keep polygon edit mode until user clicks outside the canvas.
      if (selectedPolygonId !== null) {
        return;
      }

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) return;

      const currentPoints = drawingPointsRef.current;
      if (currentPoints.length >= 3 && distance(pointer, currentPoints[0]) <= 12) {
        finalizePolygon(currentPoints);
        return;
      }

      const nextPoints = [...currentPoints, pointer];
      setDrawingPoints(nextPoints);
      setPreviewPointer(null);
    };

    const handleMouseMove = (options) => {
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed) return;

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) {
        setPreviewPointer(null);
        return;
      }

      if (drawingPointsRef.current.length > 0) {
        setPreviewPointer(pointer);
      }
    };

    const handleObjectMoving = (event) => {
      const target = event.target;
      if (!target?.isPolygonVertexHandle) return;
      if (readOnly) return;

      const radius = Number(target.radius ?? 0);
      const fallbackCenter = {
        x: Number(target.left ?? 0) + radius,
        y: Number(target.top ?? 0) + radius,
      };
      const pointer = event.e
        ? clampPointerToImageBounds(fabricCanvas.getPointer(event.e))
        : fallbackCenter;

      target.set({
        left: pointer.x - radius,
        top: pointer.y - radius,
      });
      target.setCoords();
      updatePolygonPreviewFromHandles(target.polygonId);
    };

    const handleObjectModified = (event) => {
      const target = event.target;
      if (!target?.isPolygonVertexHandle) return;
      if (readOnly) return;
      updatePolygonFromHandles(target.polygonId);
    };

    const handleKeyDown = (event) => {
      const tagName = event.target?.tagName?.toUpperCase?.();
      const isEditableTarget =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        event.target?.isContentEditable ||
        event.target?.closest?.("[contenteditable='true']");
      if (isEditableTarget) return;

      if (event.key === "Escape") {
        event.preventDefault();
        clearDrawingState();
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        finalizePolygon(drawingPointsRef.current);
        return;
      }

      if (event.key === "Backspace" && drawingPointsRef.current.length > 0) {
        event.preventDefault();
        const nextPoints = drawingPointsRef.current.slice(0, -1);
        setDrawingPoints(nextPoints);
      }
    };

    fabricCanvas.on("mouse:down", handleMouseDown);
    fabricCanvas.on("mouse:move", handleMouseMove);
    fabricCanvas.on("object:moving", handleObjectMoving);
    fabricCanvas.on("object:modified", handleObjectModified);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      fabricCanvas.off("mouse:down", handleMouseDown);
      fabricCanvas.off("mouse:move", handleMouseMove);
      fabricCanvas.off("object:moving", handleObjectMoving);
      fabricCanvas.off("object:modified", handleObjectModified);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    clampPointerToImageBounds,
    clearDrawingState,
    fabricCanvas,
    finalizePolygon,
    isDrawing,
    isPanning,
    isPointerInsideImageBounds,
    isReady,
    isSpacePressed,
    onPolygonSelect,
    readOnly,
    selectedPolygonId,
    updatePolygonFromHandles,
    updatePolygonPreviewFromHandles,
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

export default PolygonCanvas;
