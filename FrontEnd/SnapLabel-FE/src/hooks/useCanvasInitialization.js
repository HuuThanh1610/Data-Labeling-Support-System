import { useState, useEffect, useCallback } from "react";
import { fabric } from "fabric";
import { getContainImageTransform } from "../helper/annotationGeometryHelper";

// Hook khởi tạo Fabric canvas, nạp ảnh nền, và quản lý zoom/pan dùng chung cho màn annotate.
export const useCanvasInitialization = (
  canvasRef,
  imageUrl,
  maxWidth = 800,
  maxHeight = 600,
) => {
  const [fabricCanvas, setFabricCanvas] = useState(null);
  const [imageRef, setImageRef] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isMouseOverCanvas, setIsMouseOverCanvas] = useState(false);
  const [lastPosX, setLastPosX] = useState(0);
  const [lastPosY, setLastPosY] = useState(0);

  useEffect(() => {
    if (!canvasRef?.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      selection: true,
      preserveObjectStacking: true,
      renderOnAddRemove: true,
      backgroundColor: null,
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [canvasRef]);

  useEffect(() => {
    if (!fabricCanvas || !imageUrl) return;

    fabric.Image.fromURL(imageUrl, (img) => {
      try {
        fabricCanvas.clear();

        const canvasWidth = maxWidth;
        const canvasHeight = maxHeight;
        const imgWidth = img.width;
        const imgHeight = img.height;

        // Dùng chung một công thức "contain + center" để tránh lệch tọa độ giữa các màn hình.
        const { scale: uniformScale, offsetX, offsetY } =
          getContainImageTransform({
            containerWidth: canvasWidth,
            containerHeight: canvasHeight,
            imageWidth: imgWidth,
            imageHeight: imgHeight,
          });

        fabricCanvas.setDimensions({
          width: canvasWidth,
          height: canvasHeight,
        });

        img.set({
          left: offsetX,
          top: offsetY,
          scaleX: uniformScale,
          scaleY: uniformScale,
          selectable: false,
          evented: false,
          objectCaching: false,
          noScaleCache: true,
        });

        fabricCanvas.add(img);
        fabricCanvas.sendToBack(img);
        fabricCanvas.renderAll();

        setImageRef({
          width: imgWidth,
          height: imgHeight,
          scaleX: uniformScale,
          scaleY: uniformScale,
          scale: uniformScale,
          offsetX,
          offsetY,
        });

        setIsReady(true);
      } catch {
        // Bỏ qua lỗi khởi tạo ảnh và giữ state trước đó.
      }
    });
  }, [fabricCanvas, imageUrl, maxWidth, maxHeight]);

  const handleZoom = useCallback(
    (delta) => {
      if (!fabricCanvas) return;

      const zoom = fabricCanvas.getZoom();
      const newZoom = Math.min(Math.max(zoom + delta * 0.01, 1), 5);

      if (newZoom !== zoom) {
        fabricCanvas.setZoom(newZoom);
        if (newZoom === 1) {
          fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
        }
        fabricCanvas.renderAll();
      }
    },
    [fabricCanvas],
  );

  const resetZoom = useCallback(() => {
    if (!fabricCanvas) return;

    fabricCanvas.setZoom(1);
    fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    fabricCanvas.renderAll();
  }, [fabricCanvas]);

  useEffect(() => {
    if (!fabricCanvas) return;

    const isEditableTarget = (target) => {
      if (!target) return false;
      const tagName = target.tagName?.toUpperCase?.();
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT"
      ) {
        return true;
      }
      return Boolean(
        target.isContentEditable ||
          target.closest?.("[contenteditable='true']"),
      );
    };

    const handleKeyDown = (e) => {
      if (e.code === "Space") {
        if (isEditableTarget(e.target)) return;
        setIsSpacePressed(true);
        e.preventDefault();
        if (isMouseOverCanvas && !isPanning) {
          fabricCanvas.defaultCursor = "grab";
        }
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === "Space") {
        setIsSpacePressed(false);
        if (isPanning) {
          setIsPanning(false);
          fabricCanvas.selection = true;
          fabricCanvas.defaultCursor = "default";
        } else if (isMouseOverCanvas) {
          fabricCanvas.defaultCursor = "default";
        }
      }
    };

    const handleMouseDown = (opt) => {
      const evt = opt.e;
      if (evt.button === 1 || (isSpacePressed && evt.button === 0)) {
        setIsPanning(true);
        fabricCanvas.selection = false;
        setLastPosX(evt.clientX);
        setLastPosY(evt.clientY);
        fabricCanvas.defaultCursor = "grabbing";
      }
    };

    const handleMouseMove = (opt) => {
      if (isPanning) {
        const evt = opt.e;
        const vpt = fabricCanvas.viewportTransform;
        vpt[4] += evt.clientX - lastPosX;
        vpt[5] += evt.clientY - lastPosY;
        fabricCanvas.requestRenderAll();
        setLastPosX(evt.clientX);
        setLastPosY(evt.clientY);
      }
    };

    const handleMouseUp = (opt) => {
      const evt = opt.e;
      if (isPanning && (evt.button === 1 || evt.button === 0)) {
        fabricCanvas.setViewportTransform(fabricCanvas.viewportTransform);
        fabricCanvas.selection = true;
        setIsPanning(false);
        fabricCanvas.defaultCursor = "default";
      }
    };

    const handleMouseWheel = (opt) => {
      const evt = opt.e;
      if (!evt) return;
      evt.preventDefault();
      evt.stopPropagation();

      let zoom = fabricCanvas.getZoom();
      zoom *= 0.999 ** evt.deltaY;
      zoom = Math.min(Math.max(zoom, 1), 5);

      const point = new fabric.Point(evt.offsetX, evt.offsetY);
      fabricCanvas.zoomToPoint(point, zoom);
      if (zoom === 1) {
        fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      }
      fabricCanvas.requestRenderAll();
    };

    const handleMouseOver = () => {
      setIsMouseOverCanvas(true);
    };

    const handleMouseOut = () => {
      setIsMouseOverCanvas(false);
      if (!isPanning) {
        fabricCanvas.defaultCursor = "default";
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    fabricCanvas.on("mouse:down", handleMouseDown);
    fabricCanvas.on("mouse:move", handleMouseMove);
    fabricCanvas.on("mouse:up", handleMouseUp);
    fabricCanvas.on("mouse:wheel", handleMouseWheel);
    fabricCanvas.on("mouse:over", handleMouseOver);
    fabricCanvas.on("mouse:out", handleMouseOut);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      fabricCanvas.off("mouse:down", handleMouseDown);
      fabricCanvas.off("mouse:move", handleMouseMove);
      fabricCanvas.off("mouse:up", handleMouseUp);
      fabricCanvas.off("mouse:wheel", handleMouseWheel);
      fabricCanvas.off("mouse:over", handleMouseOver);
      fabricCanvas.off("mouse:out", handleMouseOut);
    };
  }, [
    fabricCanvas,
    isPanning,
    isSpacePressed,
    isMouseOverCanvas,
    lastPosX,
    lastPosY,
  ]);

  return {
    fabricCanvas,
    imageRef,
    isReady,
    handleZoom,
    resetZoom,
    isPanning,
    isSpacePressed,
  };
};
