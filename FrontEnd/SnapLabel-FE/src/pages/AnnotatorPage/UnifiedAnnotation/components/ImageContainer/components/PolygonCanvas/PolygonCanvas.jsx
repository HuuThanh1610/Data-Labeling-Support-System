import React, { useCallback, useEffect, useRef } from "react";
import { fabric } from "fabric";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import { usePolygonSync } from "../../../../../../../hooks/usePolygonSync";
import { usePolygonDrawing } from "../../../../../../../hooks/usePolygonDrawing";
import {
  hexToRgba,
  resolvePolygonLabelPosition,
} from "../../../../../../../helper/polygonHelper";
import DrawingControls from "../DrawingControls";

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
  const polygonsRef = useRef(polygons);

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

  const {
    clampPointerToImageBounds,
    toImagePoint,
    handleDrawingMouseDown,
    handleDrawingMouseMove,
    handleDrawingKeyDown,
  } = usePolygonDrawing({
    fabricCanvas,
    imageRef,
    polygons,
    currentItemId,
    defaultLabelId,
    defaultLabelName,
    onPolygonsChange,
    onPolygonSelect,
    isDrawing,
    readOnly,
    isPanning,
    isSpacePressed,
    selectedPolygonId,
  });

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

  usePolygonSync(
    fabricCanvas,
    imageRef,
    polygons,
    currentItemId,
    labelSchema,
    readOnly,
    selectedPolygonId,
    resolvePolygonLabelPosition,
  );

  useEffect(() => {
    if (!fabricCanvas || !isReady) return;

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

    fabricCanvas.on("mouse:down", handleDrawingMouseDown);
    fabricCanvas.on("mouse:move", handleDrawingMouseMove);
    fabricCanvas.on("object:moving", handleObjectMoving);
    fabricCanvas.on("object:modified", handleObjectModified);
    document.addEventListener("keydown", handleDrawingKeyDown);

    return () => {
      fabricCanvas.off("mouse:down", handleDrawingMouseDown);
      fabricCanvas.off("mouse:move", handleDrawingMouseMove);
      fabricCanvas.off("object:moving", handleObjectMoving);
      fabricCanvas.off("object:modified", handleObjectModified);
      document.removeEventListener("keydown", handleDrawingKeyDown);
    };
  }, [
    clampPointerToImageBounds,
    fabricCanvas,
    handleDrawingKeyDown,
    handleDrawingMouseDown,
    handleDrawingMouseMove,
    isReady,
    readOnly,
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
