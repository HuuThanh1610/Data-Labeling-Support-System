import { useState, useEffect, useCallback } from "react";
import { fabric } from "fabric";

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

  // Initialize canvas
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

  // Load image when URL changes
  useEffect(() => {
    if (!fabricCanvas || !imageUrl) return;

    setIsReady(false);

    fabric.Image.fromURL(imageUrl, (img) => {
      try {
        fabricCanvas.clear();
        // Calculate scaling and positioning
        const canvasWidth = maxWidth;
        const canvasHeight = maxHeight;

        const imgWidth = img.width;
        const imgHeight = img.height;

        // Fill container exactly (khít khung), dùng scale riêng cho X và Y
        const scaleX = canvasWidth / imgWidth;
        const scaleY = canvasHeight / imgHeight;

        // Set canvas size = container size
        fabricCanvas.setDimensions({
          width: canvasWidth,
          height: canvasHeight,
        });

        // Configure image - stretch to fill
        img.set({
          left: 0,
          top: 0,
          scaleX: scaleX,
          scaleY: scaleY,
          selectable: false,
          evented: false,
        });

        fabricCanvas.add(img);
        fabricCanvas.sendToBack(img);
        fabricCanvas.renderAll();

        // Store image reference for coordinate calculations (scaleX/scaleY riêng)
        setImageRef({
          width: imgWidth,
          height: imgHeight,
          scaleX: scaleX,
          scaleY: scaleY,
          scale: scaleX, // backward compat
        });

        setIsReady(true);
      } catch (error) {}
    });
  }, [fabricCanvas, imageUrl, maxWidth, maxHeight]);

  // Zoom handlers
  const handleZoom = useCallback(
    (delta) => {
      if (!fabricCanvas) return;

      const zoom = fabricCanvas.getZoom();
      const newZoom = Math.min(Math.max(zoom + delta * 0.01, 1), 5);

      if (newZoom !== zoom) {
        fabricCanvas.setZoom(newZoom);

        // If zoomed out to original size (1.0), reset viewport position too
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
    fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]); // Reset viewport position
    fabricCanvas.renderAll();
  }, [fabricCanvas]);

  // Enable panning when holding Space key + left mouse button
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
      return Boolean(target.isContentEditable || target.closest?.("[contenteditable='true']"));
    };

    const handleKeyDown = (e) => {
      // Track when Space is pressed (enable panning by holding + drag)
      if (e.code === "Space") {
        if (isEditableTarget(e.target)) return;
        setIsSpacePressed(true);
        e.preventDefault(); // Prevent page scroll
        if (isMouseOverCanvas && !isPanning) {
          fabricCanvas.defaultCursor = "grab";
        }
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === "Space") {
        setIsSpacePressed(false);
        // If was panning, stop it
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
      // Enable panning with middle mouse button OR when Space + left button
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
    fabricCanvas.on("mouse:over", handleMouseOver);
    fabricCanvas.on("mouse:out", handleMouseOut);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      fabricCanvas.off("mouse:down", handleMouseDown);
      fabricCanvas.off("mouse:move", handleMouseMove);
      fabricCanvas.off("mouse:up", handleMouseUp);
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
