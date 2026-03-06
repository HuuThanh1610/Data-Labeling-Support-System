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
  readOnly,
}) {
  return (
    <div className="flex-1 relative bg-slate-50 overflow-hidden">
      {/* Img luôn render, ẩn khi bounding_box để giữ kích thước layout */}
      <img
        ref={imgRef}
        src={item.imageUrl}
        alt={item.filename}
        onLoad={onImgLoad}
        className="absolute inset-0 w-full h-full"
        style={{
          objectFit: "fill",
        }}
      />

      {/* Canvas overlay chiếm đúng cùng vùng khi ở chế độ bounding_box */}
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
            isDrawing={!readOnly}
            onDrawingChange={() => {}}
          />
          {/* Transparent overlay để block mọi tương tác khi readOnly */}
          {readOnly && (
            <div className="absolute inset-0" style={{ cursor: "default" }} />
          )}
        </div>
      )}
    </div>
  );
}

export default ImageContainer;
