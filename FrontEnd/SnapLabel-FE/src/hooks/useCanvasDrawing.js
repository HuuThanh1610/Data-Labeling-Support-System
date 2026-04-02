import { useState, useRef, useCallback } from "react";
import { fabric } from "fabric";

// Hook quản lý luồng vẽ box theo nhiều điểm tạm trên Fabric canvas.
export const useCanvasDrawing = (fabricCanvas, onBoxCreate) => {
  // useState: dữ liệu này ảnh hưởng UI/logic hiển thị, nên đổi là component sẽ render lại.
  const [drawingPoints, setDrawingPoints] = useState([]);
  // useRef: như "hộp giữ đồ" qua nhiều lần render.
  // Dùng ref cho object tạm vì mouse move chạy liên tục; nếu dùng state sẽ dễ gây render quá nhiều.
  // Đổi ref.current KHÔNG làm component render lại.
  const tempPolygonRef = useRef(null);
  const tempLineRef = useRef(null);

  // useCallback: giữ ổn định "địa chỉ hàm" giữa các lần render.
  // Hữu ích khi hàm được dùng trong listener/sự kiện để tránh tạo hàm mới không cần thiết.
  // Hàm chỉ được tạo lại khi dependency thay đổi.
  // Thêm một điểm vẽ mới.
  const addDrawingPoint = useCallback(
    (pointer) => {
      if (!fabricCanvas) return;

      const newPoints = [...drawingPoints, pointer];
      setDrawingPoints(newPoints);

      // Xóa polygon tạm trước đó bằng ref hiện tại.
      if (tempPolygonRef.current) {
        fabricCanvas.remove(tempPolygonRef.current);
        tempPolygonRef.current = null;
      }

      // Xóa preview line cũ bằng ref hiện tại.
      if (tempLineRef.current) {
        fabricCanvas.remove(tempLineRef.current);
        tempLineRef.current = null;
      }

      // Vẽ phần hiển thị tạm trong lúc người dùng đang chấm điểm.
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

      // Thêm marker cho điểm vừa chấm.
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

      // Tự động hoàn tất khi đủ 4 điểm.
      // Dùng newPoints trực tiếp để luôn lấy dữ liệu mới nhất trong lần click hiện tại.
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

  // Preview line từ điểm cuối tới con trỏ.
  // Nhờ ref, ta luôn biết line tạm hiện tại là object nào để xóa đúng object đó.
  const updatePreviewLine = useCallback(
    (pointer) => {
      if (!fabricCanvas || drawingPoints.length === 0) return;

      // Xóa line cũ qua ref (tránh giữ tham chiếu cũ/stale).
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

  // Hoàn tất phiên vẽ hiện tại (khi user bấm Enter hoặc trigger từ bên ngoài).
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

  // Xóa toàn bộ trạng thái vẽ tạm hiện tại:
  // - xóa object tạm trên canvas
  // - reset ref tạm
  // - reset danh sách điểm đang vẽ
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
