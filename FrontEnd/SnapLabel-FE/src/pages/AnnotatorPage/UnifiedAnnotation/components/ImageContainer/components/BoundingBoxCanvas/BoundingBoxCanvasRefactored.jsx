import React, { useRef, useEffect, useCallback } from "react";
import { useCanvasInitialization } from "../../../../../../../hooks/useCanvasInitialization";
import { useCanvasDrawing } from "../../../../../../../hooks/useCanvasDrawing";
import { useBoundingBoxSync } from "../../../../../../../hooks/useBoundingBoxSync";
import { BOX_COLORS } from "../../../../../../../helper/boundingBoxHelper";
import {
  BOX_LABEL_TOP_OFFSET,
  canvasRectToImageRect,
  clampPointToBounds,
  clampRectToImageBounds,
  getImageBoundsFromRef,
  isPointInsideBounds,
} from "../../../../../../../helper/annotationGeometryHelper";
import DrawingControls from "../DrawingControls";

/**
 * Canvas vẽ Bounding Box đã tách nhỏ logic:
 * - Hook khởi tạo canvas + nạp ảnh
 * - Hook xử lý thao tác vẽ theo điểm
 * - Hook đồng bộ box từ state lên Fabric
 * - UI control (reset zoom, loading, hướng dẫn)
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

  // Khởi tạo Fabric canvas và nạp ảnh nền.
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

  // Tạo box mới từ vùng người dùng vừa vẽ.
  const handleBoxCreate = useCallback(
    (left, top, width, height) => {
      if (!imageRef) return;

      // Người dùng vẽ trong hệ canvas, còn API lưu theo pixel ảnh gốc.
      const pixelCoords = canvasRectToImageRect(
        { left, top, width, height },
        imageRef,
      );
      // Kẹp tọa độ trước khi lưu để không âm và không vượt biên ảnh.
      const boundedCoords = clampRectToImageBounds(pixelCoords, imageRef, {
        minWidth: 1,
        minHeight: 1,
      });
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

      const canvasLeft = Number(activeObject.left ?? 0);
      const canvasTop = Number(activeObject.top ?? 0);
      const canvasWidth =
        Number(activeObject.width ?? 0) * Number(activeObject.scaleX ?? 1);
      const canvasHeight =
        Number(activeObject.height ?? 0) * Number(activeObject.scaleY ?? 1);

      // Dùng cùng công thức convert cho move/resize để dữ liệu luôn nhất quán.
      const pixelCoords = canvasRectToImageRect(
        {
          left: canvasLeft,
          top: canvasTop,
          width: canvasWidth,
          height: canvasHeight,
        },
        imageRef,
      );
      const boundedCoords = clampRectToImageBounds(pixelCoords, imageRef, {
        minWidth: 1,
        minHeight: 1,
      });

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

  // Hook vẽ: truyền trực tiếp fabricCanvas để xử lý sự kiện chuột theo thời gian thực.
  const {
    drawingPoints,
    addDrawingPoint,
    updatePreviewLine,
    completeDrawing,
    clearDrawing,
  } = useCanvasDrawing(fabricCanvas, handleBoxCreate);

  // Hook đồng bộ box từ state lên canvas.
  useBoundingBoxSync(
    fabricCanvas,
    imageRef,
    boundingBoxes,
    currentItemId,
    labelSchema,
    readOnly,
    selectedBoxId,
  );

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

  // Đăng ký toàn bộ sự kiện canvas (chuột, bàn phím, selection).
  useEffect(() => {
    if (!fabricCanvas || !isReady) return;

    // Sự kiện chuột.
    const handleMouseDown = (options) => {
      if (!isDrawing) return;
      // Không vẽ khi đang pan, dùng chuột giữa, hoặc đang giữ phím Space.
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

    // Sự kiện bàn phím.
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        clearDrawing();
      }
    };

    // Sự kiện chọn object.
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
        top: (activeObject.top ?? linkedText.top) - BOX_LABEL_TOP_OFFSET,
      });
      fabricCanvas.requestRenderAll();
    };

    const handleObjectModified = (e) => {
      if (readOnly) return;
      updateBoxFromCanvasObject(e.target);
    };

    // Gắn listener.
    fabricCanvas.on("mouse:down", handleMouseDown);
    fabricCanvas.on("mouse:move", handleMouseMove);
    document.addEventListener("keydown", handleKeyDown);
    fabricCanvas.on("selection:created", handleSelectionCreated);
    fabricCanvas.on("selection:updated", handleSelectionCreated);
    fabricCanvas.on("object:moving", handleObjectMoving);
    fabricCanvas.on("object:modified", handleObjectModified);

    // Gỡ listener khi unmount hoặc dependency đổi.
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


