import React from "react";
import AnnotationPageHeader from "./AnnotationPageHeader";
import AnnotationActionBar from "./AnnotationActionBar";
import AnnotationSidebar from "./AnnotationSidebar/AnnotationSidebar";
import ImageContainer from "./ImageContainer/ImageContainer";
import ImageNavBar from "./ImageNavBar";

// Dàn layout chính của trang annotate: header, vùng ảnh, action bar và sidebar thao tác.
const UnifiedAnnotationWorkspace = ({
  taskId,
  annotatedCount,
  totalCount,
  progress,
  readOnly,
  backTarget,
  currentItem,
  currentItemIndex,
  annotationType,
  imgRef,
  imgSize,
  handleImageLoad,
  boundingBoxes,
  polygons,
  selectedBoxId,
  selectedPolygonId,
  labelSchema,
  updateBoundingBoxes,
  updatePolygons,
  setSelectedBoxIdLocal,
  setSelectedPolygonIdLocal,
  activeBoxLabel,
  activePolygonLabel,
  handlePreviousItem,
  handleNextItem,
  handleClearSelection,
  handleSubmitAnnotation,
  submitting,
  selectedLabels,
  handleLabelSelect,
  handleBoundingBoxDelete,
  handlePolygonDelete,
  handleBoxLabelAssign,
  handlePolygonLabelAssign,
}) => (
  <div className="h-screen bg-gray-50 flex flex-col">
    <AnnotationPageHeader
      taskId={taskId}
      annotatedCount={annotatedCount}
      totalCount={totalCount}
      progress={progress}
      readOnly={readOnly}
      backTarget={backTarget}
    />

    <div className="flex-1 flex overflow-hidden">
      <div className="flex-1 flex flex-col bg-white">
        <ImageNavBar
          filename={currentItem.filename}
          currentIndex={currentItemIndex}
          totalCount={totalCount}
          onPrevious={handlePreviousItem}
          onNext={handleNextItem}
        />

        <ImageContainer
          item={currentItem}
          imgRef={imgRef}
          annotationType={annotationType}
          imgSize={imgSize}
          onImgLoad={handleImageLoad}
          boundingBoxes={boundingBoxes}
          polygons={polygons}
          selectedBoxId={selectedBoxId}
          selectedPolygonId={selectedPolygonId}
          labelSchema={labelSchema}
          onBoxesChange={updateBoundingBoxes}
          onPolygonsChange={updatePolygons}
          onBoxSelect={setSelectedBoxIdLocal}
          onPolygonSelect={setSelectedPolygonIdLocal}
          readOnly={readOnly}
          defaultBoxLabelId={activeBoxLabel?.id ?? null}
          defaultBoxLabelName={activeBoxLabel?.name || ""}
          defaultPolygonLabelId={activePolygonLabel?.id ?? null}
          defaultPolygonLabelName={activePolygonLabel?.name || ""}
        />

        <AnnotationActionBar
          currentIndex={currentItemIndex}
          totalCount={totalCount}
          annotationType={annotationType}
          onClear={handleClearSelection}
          onSubmit={handleSubmitAnnotation}
          readOnly={readOnly}
          submitting={submitting}
        />
      </div>

      <AnnotationSidebar
        annotationType={annotationType}
        schemaAnnotationType={labelSchema[0]?.type || ""}
        labelSchema={labelSchema}
        selectedLabels={selectedLabels}
        currentItem={currentItem}
        boundingBoxes={boundingBoxes}
        polygons={polygons}
        selectedBoxId={selectedBoxId}
        selectedPolygonId={selectedPolygonId}
        onLabelSelect={handleLabelSelect}
        onBoxSelect={setSelectedBoxIdLocal}
        onPolygonSelect={setSelectedPolygonIdLocal}
        onDeleteBox={handleBoundingBoxDelete}
        onDeletePolygon={handlePolygonDelete}
        onBoxesChange={updateBoundingBoxes}
        onPolygonsChange={updatePolygons}
        onBoxLabelAssign={handleBoxLabelAssign}
        onPolygonLabelAssign={handlePolygonLabelAssign}
        activeBoxLabelId={activeBoxLabel?.id ?? null}
        activePolygonLabelId={activePolygonLabel?.id ?? null}
        readOnly={readOnly}
      />
    </div>
  </div>
);

export default UnifiedAnnotationWorkspace;
