import React, { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import { usePolygonSync } from "../../../../../../../hooks/usePolygonSync";
import {
  getNextPolygonColor,
  getPolygonDistance,
  hexToRgba,
  resolvePolygonLabelPosition,
} from "../../../../../../../helper/polygonHelper";
import {
  canvasPointToImagePoint,
  clampPointToBounds,
  getImageBoundsFromRef,
  isPointInsideBounds,
} from "../../../../../../../helper/annotationGeometryHelper";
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

  // Lay polygon cua dung item hien tai.
  const getCurrentItemPolygons = useCallback(
    () =>
      (polygons || []).filter(
        (polygon) => String(polygon.itemId) === String(currentItemId),
      ),
    [polygons, currentItemId],
  );

  // Bounds anh hien thi tren canvas (co tinh den zoom/pan).
  const getImageBounds = useCallback(() => {
    return getImageBoundsFromRef(imageRef);
  }, [imageRef]);

  const isPointerInsideImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return false;

      return isPointInsideBounds(pointer, bounds);
    },
    [getImageBounds],
  );

  const clampPointerToImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return pointer;

      return clampPointToBounds(pointer, bounds);
    },
    [getImageBounds],
  );

  // Xoa cac object tam de tranh ve chong.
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

  // Ve cac diem/duong preview trong luc dang cham polygon.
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

  // Reset session ve dang do (diem tam + pointer tam).
  const clearDrawingState = useCallback(() => {
    setDrawingPoints([]);
    drawingPointsRef.current = [];
    setPreviewPointer(null);
    clearTemporaryDrawing();
  }, [clearTemporaryDrawing]);

  const toImagePoint = useCallback(
    (canvasPoint) => {
      if (!imageRef) return { x: 0, y: 0 };
      // Luu diem theo toa do anh goc de du lieu khong bi lech boi zoom/pan.
      return canvasPointToImagePoint(canvasPoint, imageRef, {
        clampToImage: true,
      });
    },
    [imageRef],
  );

  const finalizePolygon = useCallback(
    (canvasPoints) => {
      // Polygon hop le can toi thieu 3 diem.
      if (!imageRef || !Array.isArray(canvasPoints) || canvasPoints.length < 3) {
        clearDrawingState();
        return;
      }

      const currentPolygons = getCurrentItemPolygons();
      const fallbackName = `Polygon ${currentPolygons.length + 1}`;
      const polygonColor = getNextPolygonColor(currentPolygons);

      const imagePoints = canvasPoints.map(toImagePoint);
      // Tao polygon moi va day len state cha.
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

      // Lay cac vertex handle theo thu tu pointIndex.
      const handles = fabricCanvas
        .getObjects()
        .filter(
          (object) =>
            object?.isPolygonVertexHandle &&
            String(object.polygonId) === String(polygonId),
        )
        .sort((a, b) => Number(a.pointIndex ?? 0) - Number(b.pointIndex ?? 0));

      if (handles.length < 3) return;

      // Convert tam handle (canvas) -> toa do anh de save.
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

      // Lay toa do moi cua handle de redraw polygon preview.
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

      // Polygon nay chi de hien thi preview khi dang keo diem.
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
    // Dung ref de event handler luon co state drawing moi nhat.
    drawingPointsRef.current = drawingPoints;
  }, [drawingPoints]);

  useEffect(() => {
    // Dung ref de event handler luon co danh sach polygon moi nhat.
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

      // Click ngoai canvas thi bo selected polygon.
      onPolygonSelect(null);
    };

    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [onPolygonSelect, readOnly, selectedPolygonId]);

  useEffect(() => {
    // Moi khi diem/pointer thay doi thi redraw preview tam.
    renderTemporaryDrawing(drawingPoints, previewPointer);
  }, [drawingPoints, previewPointer, renderTemporaryDrawing]);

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

    const handleMouseDown = (options) => {
      // Moi click hop le tren anh se la 1 lan "cham" them vertex.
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
      // Click gan diem dau (va da co >=3 diem) thi dong polygon.
      if (
        currentPoints.length >= 3 &&
        getPolygonDistance(pointer, currentPoints[0]) <= 12
      ) {
        finalizePolygon(currentPoints);
        return;
      }

      const nextPoints = [...currentPoints, pointer];
      // Them diem moi vao polygon dang ve.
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

      // Da co it nhat 1 diem thi ve duong preview den con tro.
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

      // Khoa handle trong anh va cap nhat polygon preview ngay lap tuc.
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
      // Ket thuc drag handle thi commit toa do moi vao state.
      updatePolygonFromHandles(target.polygonId);
    };

    const handleKeyDown = (event) => {
      const tagName = event.target?.tagName?.toUpperCase?.();
      // Bo qua phim tat neu user dang go trong input/textarea/select/contenteditable.
      const isEditableTarget =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        event.target?.isContentEditable ||
        event.target?.closest?.("[contenteditable='true']");
      if (isEditableTarget) return;

      // Esc: huy session ve polygon dang do.
      if (event.key === "Escape") {
        event.preventDefault();
        clearDrawingState();
        return;
      }

      // Enter: chot polygon voi danh sach diem hien tai.
      if (event.key === "Enter") {
        event.preventDefault();
        finalizePolygon(drawingPointsRef.current);
        return;
      }

      // Backspace: xoa diem vua them gan nhat.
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

