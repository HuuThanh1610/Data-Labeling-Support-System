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

  // Lấy polygon của đúng item hiện tại.
  const getCurrentItemPolygons = useCallback(
    () =>
      (polygons || []).filter(
        (polygon) => String(polygon.itemId) === String(currentItemId),
      ),
    [polygons, currentItemId],
  );

  // Bounds ảnh hiển thị trên canvas (có tính đến zoom/pan).
  const getImageBounds = useCallback(() => {
    return getImageBoundsFromRef(imageRef);
  }, [imageRef]);

  // Kiểm tra con trỏ có nằm trong vùng ảnh đang hiển thị hay không.
  const isPointerInsideImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return false;

      return isPointInsideBounds(pointer, bounds);
    },
    [getImageBounds],
  );

  // Nếu con trỏ vượt biên ảnh thì kẹp lại vào biên gần nhất.
  const clampPointerToImageBounds = useCallback(
    (pointer) => {
      const bounds = getImageBounds();
      if (!bounds || !pointer) return pointer;

      return clampPointToBounds(pointer, bounds);
    },
    [getImageBounds],
  );

  // Xóa các object tạm để tránh vẽ chồng.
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

  // Vẽ các điểm/đường preview trong lúc đang chấm polygon.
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

  // Reset session về trạng thái đang vẽ (điểm tạm + pointer tạm).
  const clearDrawingState = useCallback(() => {
    setDrawingPoints([]);
    drawingPointsRef.current = [];
    setPreviewPointer(null);
    clearTemporaryDrawing();
  }, [clearTemporaryDrawing]);

  // Đổi 1 điểm trong hệ canvas sang hệ tọa độ ảnh gốc để lưu DB/API.
  const toImagePoint = useCallback(
    (canvasPoint) => {
      if (!imageRef) return { x: 0, y: 0 };
      // Lưu điểm theo tọa độ ảnh gốc để dữ liệu không bị lệch bởi zoom/pan.
      return canvasPointToImagePoint(canvasPoint, imageRef, {
        clampToImage: true,
      });
    },
    [imageRef],
  );

  // Chốt polygon mới từ danh sách điểm đang vẽ.
  // Hàm này được gọi khi:
  // - Nhấn Enter trong handleKeyDown.
  // - Click gần điểm đầu tiên (đóng polygon bằng chuột).
  const finalizePolygon = useCallback(
    (canvasPoints) => {
      // Polygon hợp lệ cần tối thiểu 3 điểm.
      if (!imageRef || !Array.isArray(canvasPoints) || canvasPoints.length < 3) {
        clearDrawingState();
        return;
      }

      const currentPolygons = getCurrentItemPolygons();
      const fallbackName = `Polygon ${currentPolygons.length + 1}`;
      const polygonColor = getNextPolygonColor(currentPolygons);

      const imagePoints = canvasPoints.map(toImagePoint);
      // Tạo polygon mới và đẩy lên state cha.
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

  // Commit tọa độ mới của polygon sau khi user thả chuột drag vertex handle.
  // Trigger chính: handleObjectModified -> updatePolygonFromHandles.
  const updatePolygonFromHandles = useCallback(
    (polygonId) => {
      if (!fabricCanvas || polygonId === null || polygonId === undefined) return;

      // Lấy các vertex handle theo thứ tự pointIndex.
      const handles = fabricCanvas
        .getObjects()
        .filter(
          (object) =>
            object?.isPolygonVertexHandle &&
            String(object.polygonId) === String(polygonId),
        )
        .sort((a, b) => Number(a.pointIndex ?? 0) - Number(b.pointIndex ?? 0));

      if (handles.length < 3) return;

      // Convert tâm handle (canvas) -> tọa độ ảnh để lưu.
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

  // Redraw polygon preview + label ngay trong lúc đang kéo vertex handle.
  // Trigger chính: handleObjectMoving -> updatePolygonPreviewFromHandles.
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

      // Lấy tọa độ mới của handle để redraw polygon preview.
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

      // Polygon này chỉ để hiển thị preview khi đang kéo điểm.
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
    // Dùng ref để event handler luôn có state drawing mới nhất.
    drawingPointsRef.current = drawingPoints;
  }, [drawingPoints]);

  useEffect(() => {
    // Dùng ref để event handler luôn có danh sách polygon mới nhất.
    polygonsRef.current = polygons;
  }, [polygons]);

  useEffect(() => {
    // Khi đang edit 1 polygon, click ra ngoài canvas sẽ bỏ chọn polygon đó.
    if (readOnly || selectedPolygonId === null || selectedPolygonId === undefined) {
      return undefined;
    }

    const handleOutsideMouseDown = (event) => {
      const canvasElement = canvasRef.current;
      const canvasContainer = canvasElement?.parentElement;
      if (!canvasContainer) return;
      if (canvasContainer.contains(event.target)) return;

      // Click ngoài canvas thì bỏ selected polygon.
      onPolygonSelect(null);
    };

    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [onPolygonSelect, readOnly, selectedPolygonId]);

  useEffect(() => {
    // Mỗi khi điểm/pointer thay đổi thì redraw preview tạm.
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

    // Chuột nhấn xuống: thêm điểm mới khi đang vẽ, hoặc đóng polygon nếu click gần điểm đầu.
    const handleMouseDown = (options) => {
      // Mỗi click hợp lệ trên ảnh sẽ là 1 lần "chấm" thêm vertex.
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed || options.e.button === 1) return;

      const targetPolygonId = options.target?.polygonId
        ? String(options.target.polygonId)
        : null;
      const isActiveTarget =
        targetPolygonId &&
        selectedPolygonId !== null &&
        String(selectedPolygonId) === targetPolygonId;

      // Nếu click đúng vertex của polygon đang chọn thì giữ hành vi drag mặc định.
      if (isActiveTarget) return;

      // Giữ chế độ edit polygon cho tới khi user click ra ngoài canvas.
      if (selectedPolygonId !== null) {
        return;
      }

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) return;

      const currentPoints = drawingPointsRef.current;
      // Click gần điểm đầu (và đã có >=3 điểm) thì đóng polygon.
      if (
        currentPoints.length >= 3 &&
        getPolygonDistance(pointer, currentPoints[0]) <= 12
      ) {
        finalizePolygon(currentPoints);
        return;
      }

      const nextPoints = [...currentPoints, pointer];
      // Thêm điểm mới vào polygon đang vẽ.
      setDrawingPoints(nextPoints);
      setPreviewPointer(null);
    };

    // Chuột di chuyển: cập nhật đường preview từ điểm cuối đến vị trí con trỏ.
    const handleMouseMove = (options) => {
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed) return;

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) {
        setPreviewPointer(null);
        return;
      }

      // Đã có ít nhất 1 điểm thì vẽ đường preview đến con trỏ.
      if (drawingPointsRef.current.length > 0) {
        setPreviewPointer(pointer);
      }
    };

    // Đang kéo vertex handle: cập nhật preview theo thời gian thực.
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

      // Khóa handle trong ảnh và cập nhật polygon preview ngay lập tức.
      target.set({
        left: pointer.x - radius,
        top: pointer.y - radius,
      });
      target.setCoords();
      updatePolygonPreviewFromHandles(target.polygonId);
    };

    // Thả vertex handle: chốt tọa độ mới vào state polygons.
    const handleObjectModified = (event) => {
      const target = event.target;
      if (!target?.isPolygonVertexHandle) return;
      if (readOnly) return;
      // Kết thúc drag handle thì commit tọa độ mới vào state.
      updatePolygonFromHandles(target.polygonId);
    };

    // Phím tắt trong lúc vẽ polygon:
    // - Esc: hủy session đang vẽ.
    // - Enter: chốt polygon hiện tại.
    // - Backspace: xóa điểm vừa thêm.
    const handleKeyDown = (event) => {
      const tagName = event.target?.tagName?.toUpperCase?.();
      // Bỏ qua phím tắt nếu user đang gõ trong input/textarea/select/contenteditable.
      const isEditableTarget =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        event.target?.isContentEditable ||
        event.target?.closest?.("[contenteditable='true']");
      if (isEditableTarget) return;

      // Esc: hủy session vẽ polygon đang dở.
      if (event.key === "Escape") {
        event.preventDefault();
        clearDrawingState();
        return;
      }

      // Enter: chốt polygon với danh sách điểm hiện tại.
      if (event.key === "Enter") {
        event.preventDefault();
        finalizePolygon(drawingPointsRef.current);
        return;
      }

      // Backspace: xóa điểm vừa thêm gần nhất.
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

