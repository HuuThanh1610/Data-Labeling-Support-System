import React, { useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import BoundingBoxCanvas from "./components/BoundingBoxCanvas/BoundingBoxCanvasRefactored";
import PolygonCanvas from "./components/PolygonCanvas/PolygonCanvas";
import BBoxOverlay from "../../../../ReviewerPage/ReviewDetail/components/ReviewImagePanel/components/BBoxOverlay";

// Viewer cho chế độ read-only:
// - Hiển thị ảnh gốc.
// - Hỗ trợ zoom/pan/reset để người dùng xem chi tiết.
// - Vẽ overlay box/polygon + label có sẵn (không cho chỉnh sửa).
function ReadOnlyImageViewer({
  item,
  imgRef,
  onImgLoad,
  annotationType,
  currentItemBoxes,
  currentItemPolygons,
}) {
  const [zoomScale, setZoomScale] = useState(1);
  const [viewerSize, setViewerSize] = useState({
    width: 0,
    height: 0,
    naturalWidth: 0,
    naturalHeight: 0,
  });

  // Lấy kích thước ảnh render + kích thước ảnh gốc để overlay map tọa độ đúng.
  const handleImageLoad = (event) => {
    const target = event.target;
    setViewerSize({
      width: target.offsetWidth,
      height: target.offsetHeight,
      naturalWidth: target.naturalWidth,
      naturalHeight: target.naturalHeight,
    });
    onImgLoad?.();
  };

  return (
    <TransformWrapper
      key={item.id}
      initialScale={1}
      minScale={1}
      maxScale={6}
      centerOnInit
      wheel={{ step: 0.15 }}
      pinch={{ step: 5 }}
      doubleClick={{ disabled: true }}
      onInit={(ref) => setZoomScale(ref.state.scale || 1)}
      onTransformed={(_, state) =>
        setZoomScale((prev) => (prev === state.scale ? prev : state.scale))
      }
    >
      {({ resetTransform }) => (
        <>
          <div className="absolute top-2 right-2 z-10">
            <button
              type="button"
              onClick={() => {
                resetTransform();
                setZoomScale(1);
              }}
              className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50"
              title="Reset zoom"
            >
              Reset
            </button>
          </div>

          <TransformComponent
            wrapperStyle={{ width: "100%", height: "100%" }}
            contentStyle={{ width: "100%", height: "100%" }}
          >
            <div className="relative w-full h-full">
              <img
                ref={imgRef}
                src={item.imageUrl}
                alt={item.filename}
                onLoad={handleImageLoad}
                className="absolute inset-0 w-full h-full object-contain select-none"
                draggable={false}
              />
              {(annotationType === "bounding_box" ||
                annotationType === "polygon") && (
                <BBoxOverlay
                  boxes={currentItemBoxes}
                  polygons={currentItemPolygons}
                  imgSize={viewerSize}
                  zoomScale={zoomScale}
                />
              )}
            </div>
          </TransformComponent>
        </>
      )}
    </TransformWrapper>
  );
}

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
  polygons,
  selectedBoxId,
  selectedPolygonId,
  labelSchema,
  onBoxesChange,
  onPolygonsChange,
  onBoxSelect,
  onPolygonSelect,
  readOnly,
  defaultBoxLabelId,
  defaultBoxLabelName,
  defaultPolygonLabelId,
  defaultPolygonLabelName,
}) {
  const currentItemBoxes = (boundingBoxes || []).filter(
    (box) => String(box.itemId) === String(item.id),
  );
  const currentItemPolygons = (polygons || []).filter(
    (polygon) => String(polygon.itemId) === String(item.id),
  );

  if (readOnly) {
    return (
      <div className="flex-1 relative bg-slate-50 overflow-hidden">
        <ReadOnlyImageViewer
          item={item}
          imgRef={imgRef}
          onImgLoad={onImgLoad}
          annotationType={annotationType}
          currentItemBoxes={currentItemBoxes}
          currentItemPolygons={currentItemPolygons}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 relative bg-slate-50 overflow-hidden">
      {/* Img luôn render, ẩn khi bounding_box hoặc polygon. No hien khi classfication*/}
      <img
        ref={imgRef}
        src={item.imageUrl}
        alt={item.filename}
        onLoad={onImgLoad}
        className="absolute inset-0 w-full h-full"
        style={{
          objectFit: "contain",
          opacity:
            annotationType === "bounding_box" || annotationType === "polygon"
              ? 0
              : 1,
          pointerEvents: "none",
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
            readOnly={readOnly}
            isDrawing={!readOnly}
            defaultLabelId={defaultBoxLabelId}
            defaultLabelName={defaultBoxLabelName}
            onDrawingChange={() => {}}
          />
        </div>
      )}

      {annotationType === "polygon" && (
        <div className="absolute inset-0">
          <PolygonCanvas
            key={item.id}
            imageUrl={item.imageUrl}
            polygons={polygons || []}
            currentItemId={item.id}
            selectedPolygonId={selectedPolygonId}
            containerWidth={imgSize.width}
            containerHeight={imgSize.height}
            onPolygonsChange={onPolygonsChange}
            onPolygonSelect={onPolygonSelect}
            labelSchema={labelSchema}
            readOnly={readOnly}
            isDrawing={!readOnly}
            defaultLabelId={defaultPolygonLabelId}
            defaultLabelName={defaultPolygonLabelName}
          />
        </div>
      )}
    </div>
  );
}

export default ImageContainer;
