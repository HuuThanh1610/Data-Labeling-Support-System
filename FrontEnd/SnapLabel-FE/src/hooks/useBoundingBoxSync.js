import { useEffect, useCallback } from "react";
import { fabric } from "fabric";

export const useBoundingBoxSync = (
  fabricCanvas,
  imageRef,
  boundingBoxes,
  currentItemId,
  labelSchema,
  isDrawing,
) => {
  // Extended color palette for better visual distinction
  const defaultColors = [
    // Primary colors
    "#FF5722", // Red Orange
    "#2196F3", // Blue
    "#4CAF50", // Green
    "#FF9800", // Orange
    "#9C27B0", // Purple
    "#00BCD4", // Cyan
    "#FFEB3B", // Yellow
    "#795548", // Brown

    // Secondary colors
    "#E91E63", // Pink
    "#3F51B5", // Indigo
    "#009688", // Teal
    "#8BC34A", // Light Green
    "#FFC107", // Amber
    "#FF5722", // Deep Orange
    "#607D8B", // Blue Grey
    "#9E9E9E", // Grey

    // Tertiary colors
    "#F44336", // Red
    "#673AB7", // Deep Purple
    "#00E676", // Green A400
    "#FF6F00", // Orange 900
    "#1DE9B6", // Teal A400
    "#FFEA00", // Yellow A400
    "#FF1744", // Red A400
    "#651FFF", // Deep Purple A400

    // Vibrant colors
    "#FF6B35", // Coral
    "#F7931E", // Orange
    "#FFD23F", // Gold
    "#06FFA5", // Mint
    "#4ECDC4", // Turquoise
    "#45B7D1", // Sky Blue
    "#96CEB4", // Sage
    "#FFEAA7", // Peach

    // Dark vibrant colors
    "#2C3E50", // Dark Blue Grey
    "#E74C3C", // Alizarin
    "#8E44AD", // Wisteria
    "#3498DB", // Peter River
    "#16A085", // Green Sea
    "#F39C12", // Orange
    "#D35400", // Pumpkin
    "#C0392B", // Pomegranate

    // Pastel colors
    "#FFB3BA", // Light Pink
    "#FFDFBA", // Light Orange
    "#FFFFBA", // Light Yellow
    "#BAFFC9", // Light Green
    "#BAE1FF", // Light Blue
    "#E1BAFF", // Light Purple
    "#FFBAF8", // Light Magenta
    "#C9BAFF", // Light Lavender
  ];

  // Helper function to convert hex color to rgba with alpha
  const hexToRgba = useCallback((hex, alpha = 0.2) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }, []);

  const getCurrentItemBoxes = useCallback(() => {
    if (!boundingBoxes || !currentItemId) return [];
    return boundingBoxes.filter((box) => box.itemId === currentItemId);
  }, [boundingBoxes, currentItemId]);

  const findLabelById = useCallback(
    (labelId) => {
      if (!labelId || !Array.isArray(labelSchema)) return null;

      // Search through all schemas and their labels
      for (const schema of labelSchema) {
        if (Array.isArray(schema.labels)) {
          const label = schema.labels.find((l) => l.id === labelId);
          if (label) return label;
        }
      }
      return null;
    },
    [labelSchema],
  );

  const getBoxColor = useCallback(
    (box) => {
      // If box has a labelId, try to find the label color
      if (box.labelId) {
        const label = findLabelById(box.labelId);
        if (label && label.color) {
          return label.color;
        }
      }

      // Use default color based on box ID for consistency
      // Simple hash of the box ID to get consistent color
      let hash = 0;
      const id = String(box.id);
      for (let i = 0; i < id.length; i++) {
        hash = (hash << 5) - hash + id.charCodeAt(i);
        hash = hash & hash; // Convert to 32bit integer
      }

      return defaultColors[Math.abs(hash) % defaultColors.length];
    },
    [findLabelById, defaultColors],
  );

  const syncBoundingBoxes = useCallback(() => {
    if (!fabricCanvas || !imageRef) return;

    try {
      const currentItemBoxes = getCurrentItemBoxes();
      console.log("🔄 Syncing", currentItemBoxes.length, "bounding boxes");

      // Remove existing boxes and labels safely
      const objectsToRemove = [];
      fabricCanvas.getObjects().forEach((obj) => {
        if (
          obj &&
          ((obj.type === "rect" && obj.boundingBoxId) ||
            (obj.type === "text" && obj.boundingBoxId))
        ) {
          objectsToRemove.push(obj);
        }
      });

      objectsToRemove.forEach((obj) => {
        try {
          fabricCanvas.remove(obj);
        } catch (e) {
          console.warn("Could not remove object:", e);
        }
      });

      // Add current item boxes
      currentItemBoxes.forEach((box) => {
        try {
          const boxColor = getBoxColor(box);

          const { width: imgWidth, height: imgHeight, scale } = imageRef;

          // Convert relative to canvas coordinates
          const left = box.x * imgWidth * scale;
          const top = box.y * imgHeight * scale;
          const width = box.width * imgWidth * scale;
          const height = box.height * imgHeight * scale;

          // Create rectangle with colored overlay
          const rect = new fabric.Rect({
            left,
            top,
            width,
            height,
            fill: hexToRgba(boxColor, 0.15), // Semi-transparent fill with box color
            stroke: boxColor,
            strokeWidth: 2,
            strokeDashArray: [5, 5],
            selectable: !isDrawing,
            evented: !isDrawing,
            cornerColor: boxColor,
            cornerSize: 8,
            transparentCorners: false,
            boundingBoxId: box.id,
          });

          fabricCanvas.add(rect);

          // Add label text
          const boxName =
            box.name ||
            `Box ${getCurrentItemBoxes().findIndex((b) => b.id === box.id) + 1}`;
          const text = new fabric.Text(boxName, {
            left: left,
            top: top - 20,
            fontSize: 12,
            fill: "#FFFFFF",
            backgroundColor: boxColor,
            selectable: false,
            evented: false,
            boundingBoxId: box.id,
            isBoxLabel: true,
          });

          fabricCanvas.add(text);
        } catch (error) {
          console.error("Error creating bounding box:", error);
        }
      });

      fabricCanvas.renderAll();
      console.log("✅ Sync completed");
    } catch (error) {
      console.error("Error syncing bounding boxes:", error);
    }
  }, [
    fabricCanvas,
    imageRef,
    getCurrentItemBoxes,
    labelSchema,
    isDrawing,
    getBoxColor,
    hexToRgba,
  ]);

  // Auto-sync when dependencies change - with safety checks
  useEffect(() => {
    if (!fabricCanvas || !imageRef) return;

    console.log("📦 Bounding boxes changed:", boundingBoxes?.length || 0);
    syncBoundingBoxes();
  }, [syncBoundingBoxes]);

  return { syncBoundingBoxes, getCurrentItemBoxes, findLabelById, getBoxColor };
};
