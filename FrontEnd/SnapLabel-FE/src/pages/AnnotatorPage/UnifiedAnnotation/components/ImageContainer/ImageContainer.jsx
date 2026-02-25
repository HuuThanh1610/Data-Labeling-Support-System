import React from "react";
import BoundingBoxCanvas from "./components/BoundingBoxCanvas/BoundingBoxCanvasRefactored";

/**
 * Khung hiển thị ảnh + canvas overlay cho bounding box.
 * Props: item, imgRef, annotationType, imgSize, onImgLoad,
 *        boundingBoxes, selectedBoxId, labelSchema,
 *        onBoxesChange, onBoxSelect
 */
function ImageContainer({
  item,
  imgRef,
  annotationType,
  imgSize,
  onImgLoad,
  boundingBoxes,
  selectedBoxId,
  labelSchema,
  onBoxesChange,
  onBoxSelect,
}) {
  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="relative inline-block max-w-full">
        {/* Luôn render img để giữ kích thước layout */}
        <img
          ref={imgRef}
          src={item.imageUrl}
          alt={item.filename}
          onLoad={onImgLoad}
          className="max-w-full h-auto border border-gray-300 rounded-lg shadow-lg"
          style={{
            visibility:
              annotationType === "bounding_box" ? "hidden" : "visible",
          }}
        />

        {/* Canvas overlay đúng kích thước ảnh khi ở chế độ bounding_box */}
        {annotationType === "bounding_box" && (
          <div className="absolute inset-0">
            <BoundingBoxCanvas
              imageUrl={item.imageUrl}
              boundingBoxes={boundingBoxes || []}
              currentItemId={item.id}
              selectedBoxId={selectedBoxId}
              containerWidth={imgSize.width}
              containerHeight={imgSize.height}
              onBoxesChange={onBoxesChange}
              onBoxSelect={onBoxSelect}
              labelSchema={labelSchema}
              isDrawing={true}
              onDrawingChange={() => {}}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default ImageContainer;
