import { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { getNextPolygonColor, getPolygonDistance } from "../helper/polygonHelper";
import {
  canvasPointToImagePoint,
  clampPointToBounds,
  getImageBoundsFromRef,
  isPointInsideBounds,
} from "../helper/annotationGeometryHelper";

// Hook quản lý toàn bộ luồng vẽ polygon:
// - Chấm điểm theo chuột
// - Vẽ preview tạm khi đang thao tác
// - Enter để chốt polygon, Esc để hủy, Backspace để lùi 1 điểm
export const usePolygonDrawing = ({
  fabricCanvas,
  imageRef,
  polygons = [],
  currentItemId,
  defaultLabelId = null,
  defaultLabelName = "",
  onPolygonsChange = () => {},
  onPolygonSelect = () => {},
  isDrawing = false,
  readOnly = false,
  isPanning = false,
  isSpacePressed = false,
  selectedPolygonId = null,
}) => {
  // Ref giữ danh sách điểm mới nhất để event handler luôn đọc đúng state hiện tại.
  const drawingPointsRef = useRef([]);
  // State dùng cho UI preview trong lúc đang chấm điểm.
  const [drawingPoints, setDrawingPoints] = useState([]);
  const [previewPointer, setPreviewPointer] = useState(null);

  // Lấy polygon thuộc đúng item hiện tại để đặt màu/tên fallback.
  const getCurrentItemPolygons = useCallback(
    () =>
      (polygons || []).filter(
        (polygon) => String(polygon.itemId) === String(currentItemId),
      ),
    [polygons, currentItemId],
  );

  // Tập hàm dùng chung cho kiểm tra và kẹp con trỏ trong vùng ảnh hiển thị.
  const getImageBounds = useCallback(() => getImageBoundsFromRef(imageRef), [imageRef]);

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

  // Xóa toàn bộ object tạm (marker, polyline preview, line preview).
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

      // Marker tròn cho từng điểm đã chấm.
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
        // Vẽ đường/khối preview của polygon đang chấm.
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
        // Vẽ đường từ điểm cuối tới vị trí con trỏ hiện tại.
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

  // Reset toàn bộ phiên vẽ đang dở.
  const clearDrawingState = useCallback(() => {
    setDrawingPoints([]);
    drawingPointsRef.current = [];
    setPreviewPointer(null);
    clearTemporaryDrawing();
  }, [clearTemporaryDrawing]);

  const toImagePoint = useCallback(
    (canvasPoint) => {
      if (!imageRef) return { x: 0, y: 0 };
      // Lưu theo hệ tọa độ ảnh gốc để không lệch khi zoom/pan.
      return canvasPointToImagePoint(canvasPoint, imageRef, {
        clampToImage: true,
      });
    },
    [imageRef],
  );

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

  const handleDrawingMouseDown = useCallback(
    (options) => {
      // Không cho vẽ khi đang readOnly, đang pan, đang giữ Space hoặc chuột giữa.
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed || options.e.button === 1) return;

      const targetPolygonId = options.target?.polygonId
        ? String(options.target.polygonId)
        : null;
      const isActiveTarget =
        targetPolygonId &&
        selectedPolygonId !== null &&
        String(selectedPolygonId) === targetPolygonId;

      // Nếu đang chọn polygon để edit thì không chấm thêm điểm mới.
      if (isActiveTarget) return;
      if (selectedPolygonId !== null) return;

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) return;

      const currentPoints = drawingPointsRef.current;
      // Click gần điểm đầu thì đóng polygon ngay.
      if (
        currentPoints.length >= 3 &&
        getPolygonDistance(pointer, currentPoints[0]) <= 12
      ) {
        finalizePolygon(currentPoints);
        return;
      }

      const nextPoints = [...currentPoints, pointer];
      // Chấm thêm một đỉnh mới.
      setDrawingPoints(nextPoints);
      setPreviewPointer(null);
    },
    [
      clampPointerToImageBounds,
      fabricCanvas,
      finalizePolygon,
      isDrawing,
      isPanning,
      isPointerInsideImageBounds,
      isSpacePressed,
      readOnly,
      selectedPolygonId,
    ],
  );

  const handleDrawingMouseMove = useCallback(
    (options) => {
      if (!isDrawing || readOnly) return;
      if (isPanning || isSpacePressed) return;

      const pointer = clampPointerToImageBounds(fabricCanvas.getPointer(options.e));
      if (!isPointerInsideImageBounds(pointer)) {
        setPreviewPointer(null);
        return;
      }

      // Chỉ hiện đường preview khi đã có ít nhất 1 điểm.
      if (drawingPointsRef.current.length > 0) {
        setPreviewPointer(pointer);
      }
    },
    [
      clampPointerToImageBounds,
      fabricCanvas,
      isDrawing,
      isPanning,
      isPointerInsideImageBounds,
      isSpacePressed,
      readOnly,
    ],
  );

  const handleDrawingKeyDown = useCallback(
    (event) => {
      const tagName = event.target?.tagName?.toUpperCase?.();
      const isEditableTarget =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        event.target?.isContentEditable ||
        event.target?.closest?.("[contenteditable='true']");
      // Bỏ qua phím tắt nếu user đang nhập trong input/textarea/select/contenteditable.
      if (isEditableTarget) return;

      // Esc: hủy phiên vẽ hiện tại.
      if (event.key === "Escape") {
        event.preventDefault();
        clearDrawingState();
        return;
      }

      // Enter: chốt polygon từ danh sách điểm hiện tại.
      if (event.key === "Enter") {
        event.preventDefault();
        finalizePolygon(drawingPointsRef.current);
        return;
      }

      // Backspace: xóa điểm vừa chấm gần nhất.
      if (event.key === "Backspace" && drawingPointsRef.current.length > 0) {
        event.preventDefault();
        const nextPoints = drawingPointsRef.current.slice(0, -1);
        setDrawingPoints(nextPoints);
      }
    },
    [clearDrawingState, finalizePolygon],
  );

  useEffect(() => {
    // Đồng bộ ref để callback sự kiện luôn đọc đúng điểm mới nhất.
    drawingPointsRef.current = drawingPoints;
  }, [drawingPoints]);

  useEffect(() => {
    // Mỗi lần điểm/con trỏ đổi thì render lại lớp preview tạm.
    renderTemporaryDrawing(drawingPoints, previewPointer);
  }, [drawingPoints, previewPointer, renderTemporaryDrawing]);

  return {
    clampPointerToImageBounds,
    toImagePoint,
    handleDrawingMouseDown,
    handleDrawingMouseMove,
    handleDrawingKeyDown,
  };
};
