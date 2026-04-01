import React, { useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import BBoxOverlay from "../../../../../components/annotation/BBoxOverlay";

function ReviewImagePanel({ item, imgSize, onImgLoad }) {
  const [zoomScale, setZoomScale] = useState(1);
  const isClassification = item.annotationType === "classification";
  const isBoundingBox = item.annotationType === "bounding_box";
  const isPolygon = item.annotationType === "polygon";
  const typeLabel = isClassification
    ? "Image classification"
    : isPolygon
      ? "Polygon"
      : "Object detection";
  const typeBadgeClass = isClassification
    ? "bg-violet-100 text-violet-700"
    : isPolygon
      ? "bg-emerald-100 text-emerald-700"
      : "bg-sky-100 text-sky-700";

  const handleImgLoad = (e) => {
    onImgLoad({
      width: e.target.offsetWidth,
      height: e.target.offsetHeight,
      naturalWidth: e.target.naturalWidth,
      naturalHeight: e.target.naturalHeight,
    });
  };

  return (
    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">Item #{item.id}</span>
        <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${typeBadgeClass}`}>
          {typeLabel}
        </span>
      </div>
      <div className="relative w-full bg-slate-50 flex-1 min-h-90 lg:min-h-0">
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
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              <div className="absolute top-2 right-2 z-10">
                <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => zoomIn(0.2)}
                  className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50 font-bold"
                  title="Zoom in"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => zoomOut(0.2)}
                  className="px-3 py-1 bg-white shadow rounded text-sm hover:bg-slate-50 font-bold"
                  title="Zoom out"
                >
                  −
                </button>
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
              </div>

              <TransformComponent
                wrapperStyle={{ width: "100%", height: "100%" }}
                contentStyle={{ width: "100%", height: "100%" }}
              >
                <div className="relative w-full h-full">
                  <img
                    src={item.imageUrl}
                    alt={`Item ${item.id}`}
                    className="absolute inset-0 w-full h-full object-contain select-none"
                    draggable={false}
                    onLoad={handleImgLoad}
                  />
                  {(isBoundingBox || isPolygon) && (
                    <BBoxOverlay
                      boxes={item.boundingBoxes}
                      polygons={item.polygons}
                      imgSize={imgSize}
                      zoomScale={zoomScale}
                    />
                  )}
                </div>
              </TransformComponent>
            </>
          )}
        </TransformWrapper>
      </div>
    </div>
  );
}

export default ReviewImagePanel;
