import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import {
  selectCurrentItem,
  selectCurrentItemIndex,
  selectDataItems,
  selectAnnotationType,
  selectBoundingBoxes,
  selectSelectedBoxId,
  selectSelectedLabels,
  selectLabelSchema,
  selectProgress,
  selectAnnotations,
  setAnnotationType,
  nextItem,
  previousItem,
  setCurrentItem,
  setDataItems,
  setLabelSchema,
  addSelectedLabel,
  removeSelectedLabel,
  clearSelectedLabels,
  addBoundingBox,
  removeBoundingBox,
  setBoundingBoxes,
  setSelectedBoxId,
  setCurrentItemIndex,
  addAnnotation,
} from "../../feature/annotator/annotatorSlice";
import BoundingBoxCanvas from "./components/BoundingBoxCanvasRefactored";
import BoundingBoxPanel from "./components/BoundingBoxPanel";

const UnifiedAnnotationPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { taskId } = useParams();

  // Track rendered image size to keep canvas same size as img
  const imgRef = useRef(null);
  const [imgSize, setImgSize] = useState({ width: 800, height: 600 });

  const currentItem = useSelector(selectCurrentItem);
  const currentItemIndex = useSelector(selectCurrentItemIndex);
  const dataItems = useSelector(selectDataItems);
  const annotationType = useSelector(selectAnnotationType);
  const boundingBoxes = useSelector(selectBoundingBoxes);
  const selectedBoxId = useSelector(selectSelectedBoxId);
  const selectedLabels = useSelector(selectSelectedLabels);
  const labelSchema = useSelector(selectLabelSchema);
  const progress = useSelector(selectProgress);
  const annotations = useSelector(selectAnnotations);

  // Mock data - only load when Redux state is empty
  useEffect(() => {
    if (dataItems.length > 0) return;

    const mockDataItems = [
      {
        id: 1,
        imageUrl:
          "https://images.unsplash.com/photo-1546026423-cc4642628d2b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "cats_and_dogs_1.jpg",
        status: "pending",
      },
      {
        id: 2,
        imageUrl:
          "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "street_scene_2.jpg",
        status: "pending",
      },
      {
        id: 3,
        imageUrl:
          "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "food_items_3.jpg",
        status: "completed",
      },
      {
        id: 4,
        imageUrl:
          "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "mountain_landscape_4.jpg",
        status: "pending",
      },
      {
        id: 5,
        imageUrl:
          "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "office_workspace_5.jpg",
        status: "pending",
      },
      {
        id: 6,
        imageUrl:
          "https://images.unsplash.com/photo-1493770348161-369560ae357d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "breakfast_table_6.jpg",
        status: "pending",
      },
      {
        id: 7,
        imageUrl:
          "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "dogs_in_park_7.jpg",
        status: "pending",
      },
      {
        id: 8,
        imageUrl:
          "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "city_traffic_8.jpg",
        status: "pending",
      },
      {
        id: 9,
        imageUrl:
          "https://images.unsplash.com/photo-1574158622682-e40e69881006?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "cats_playing_9.jpg",
        status: "pending",
      },
      {
        id: 10,
        imageUrl:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
        filename: "person_working_10.jpg",
        status: "pending",
      },
    ];

    const mockLabelSchema = [
      {
        id: 1,
        name: "Loại đối tượng",
        type: "single_select",
        labels: [
          { id: 1, name: "Người", color: "#FF5722" },
          { id: 2, name: "Ô tô", color: "#2196F3" },
          { id: 3, name: "Xe đạp", color: "#4CAF50" },
          { id: 4, name: "Động vật", color: "#FF9800" },
        ],
      },
      {
        id: 2,
        name: "Chất lượng",
        type: "single_select",
        labels: [
          { id: 5, name: "Tốt", color: "#4CAF50" },
          { id: 6, name: "Trung bình", color: "#FF9800" },
          { id: 7, name: "Kém", color: "#F44336" },
        ],
      },
    ];

    // Add annotationType and selectedLabels to each item
    const itemsWithDefaults = mockDataItems.map((item) => ({
      ...item,
      annotationType: item.annotationType || "",
      selectedLabels: item.selectedLabels || [],
    }));

    dispatch(setDataItems(itemsWithDefaults));
    dispatch(setLabelSchema(mockLabelSchema));
    dispatch(setCurrentItem(itemsWithDefaults[0]));
    dispatch(setCurrentItemIndex(0));
    dispatch(setAnnotationType(itemsWithDefaults[0].annotationType || ""));
  }, [dispatch, taskId]); // eslint-disable-line

  // Sync annotationType + selectedLabels from dataItems on navigation.
  // Reset annotationType ONLY if the item has no existing labels/boxes.
  useEffect(() => {
    if (dataItems.length === 0) return;

    const targetItem = dataItems[currentItemIndex] || dataItems[0];
    let annotationTypeToSet = targetItem.annotationType || "";

    if (annotationTypeToSet === "classification") {
      const hasLabels =
        targetItem.selectedLabels && targetItem.selectedLabels.length > 0;
      if (!hasLabels) annotationTypeToSet = "";
    } else if (annotationTypeToSet === "bounding_box") {
      const hasBoxes = boundingBoxes.some(
        (box) => box.itemId === targetItem.id,
      );
      if (!hasBoxes) annotationTypeToSet = "";
    }

    dispatch(setCurrentItem(targetItem));
    dispatch(setAnnotationType(annotationTypeToSet));
    dispatch(clearSelectedLabels());
    if (
      annotationTypeToSet === "classification" &&
      targetItem.selectedLabels?.length > 0
    ) {
      targetItem.selectedLabels.forEach((label) =>
        dispatch(addSelectedLabel(label)),
      );
    }
  }, [currentItemIndex, dataItems.length]); // eslint-disable-line

  const handleAnnotationTypeChange = (type) => {
    dispatch(setAnnotationType(type));
    dispatch(clearSelectedLabels());
    // Save to current item so it persists on navigation
    if (currentItem) {
      const updatedItems = dataItems.map((item) =>
        item.id === currentItem.id
          ? { ...item, annotationType: type, selectedLabels: [] }
          : item,
      );
      dispatch(setDataItems(updatedItems));
    }
  };

  // Khóa type selector khi item đang CÓ data thực sự (boxes hoặc labels)
  // Khi box/label rỗng → luôn mở khóa dù annotationType đang là gì
  const currentItemBoxes = currentItem
    ? boundingBoxes.filter((box) => box.itemId === currentItem.id)
    : [];
  const isTypeLocked = currentItemBoxes.length > 0 || selectedLabels.length > 0;

  const handleLabelSelect = (schemaId, labelId) => {
    const schema = labelSchema.find((s) => s.id === schemaId);
    if (!schema) return;

    let newSelectedLabels;

    if (schema.type === "single_select") {
      const filteredLabels = selectedLabels.filter(
        (item) => item.schemaId !== schemaId,
      );
      dispatch(clearSelectedLabels());
      filteredLabels.forEach((item) => dispatch(addSelectedLabel(item)));
      dispatch(addSelectedLabel({ schemaId, labelId }));
      newSelectedLabels = [...filteredLabels, { schemaId, labelId }];
    } else {
      const existingLabel = selectedLabels.find(
        (item) => item.labelId === labelId,
      );
      if (existingLabel) {
        dispatch(removeSelectedLabel(labelId));
        newSelectedLabels = selectedLabels.filter(
          (item) => item.labelId !== labelId,
        );
      } else {
        dispatch(addSelectedLabel({ schemaId, labelId }));
        newSelectedLabels = [...selectedLabels, { schemaId, labelId }];
      }
    }

    // Save to current item so labels persist on navigation
    if (currentItem) {
      const updatedItems = dataItems.map((item) =>
        item.id === currentItem.id
          ? { ...item, selectedLabels: newSelectedLabels }
          : item,
      );
      dispatch(setDataItems(updatedItems));
    }
  };

  const handleBoundingBoxCreate = (boxData) => {
    const newBox = {
      id: Date.now().toString(),
      ...boxData,
      itemId: currentItem.id,
      labels: [],
    };
    dispatch(addBoundingBox(newBox));
  };

  const handleBoundingBoxDelete = (boxId) => {
    dispatch(removeBoundingBox(boxId));
    // Giữ nguyên annotationType, useEffect sẽ reset khi chuyển ảnh/rời trang nếu item trống
  };

  const handleClearSelection = () => {
    dispatch(clearSelectedLabels());
    // Chỉ xóa labels, giữ nguyên annotationType
    // useEffect sẽ reset khi chuyển ảnh/rời trang nếu item không có labels
    if (currentItem) {
      const updatedItems = dataItems.map((item) =>
        item.id === currentItem.id ? { ...item, selectedLabels: [] } : item,
      );
      dispatch(setDataItems(updatedItems));
    }
  };

  const saveCurrentItemState = () => {
    if (currentItem) {
      const updatedItems = dataItems.map((item) =>
        item.id === currentItem.id
          ? { ...item, annotationType, selectedLabels }
          : item,
      );
      dispatch(setDataItems(updatedItems));
    }
  };

  const handleNextItem = () => {
    saveCurrentItemState();
    dispatch(nextItem());
    // useEffect will sync state for the new item
  };

  const handlePreviousItem = () => {
    saveCurrentItemState();
    dispatch(previousItem());
    // useEffect will sync state for the new item
  };

  const handleSubmitAnnotation = () => {
    if (!annotationType) {
      alert("Vui lòng chọn kiểu gán nhãn");
      return;
    }
    if (annotationType === "classification" && selectedLabels.length === 0) {
      alert("Vui lòng chọn ít nhất một nhãn");
      return;
    }
    const currentItemBoxes = boundingBoxes.filter(
      (box) => box.itemId === currentItem.id,
    );
    if (annotationType === "bounding_box" && currentItemBoxes.length === 0) {
      alert("Vui lòng vẽ ít nhất một bounding box");
      return;
    }

    const annotation = {
      id: Date.now(),
      itemId: currentItem.id,
      annotationType,
      labels: annotationType === "classification" ? selectedLabels : [],
      boundingBoxes: annotationType === "bounding_box" ? currentItemBoxes : [],
      timestamp: new Date().toISOString(),
    };
    dispatch(addAnnotation(annotation));

    if (currentItemIndex < dataItems.length - 1) {
      handleNextItem();
    } else {
      alert("Đã hoàn thành tất cả ảnh!");
    }
  };

  if (!currentItem) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Đang tải task gán nhãn...</p>
        </div>
      </div>
    );
  }

  const annotatedCount = new Set([
    ...annotations.map((a) => a.itemId),
    ...dataItems
      .filter(
        (item) =>
          (item.selectedLabels && item.selectedLabels.length > 0) ||
          boundingBoxes.some((box) => box.itemId === item.id),
      )
      .map((item) => item.id),
  ]).size;

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate("/annotator/tasks")}
              className="text-gray-600 hover:text-gray-900"
            >
              ← Quay lại danh sách task
            </button>
            <h1 className="text-xl font-semibold text-gray-900">
              Task gán nhãn #{taskId}
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              Đã gán nhãn: {annotatedCount}/{dataItems.length} ảnh
            </span>
            <div className="w-48 bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Image Area */}
        <div className="flex-1 flex flex-col bg-white">
          {/* Image Header */}
          <div className="border-b border-gray-200 px-6 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">
                {currentItem.filename}
              </h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePreviousItem}
                  disabled={currentItemIndex === 0}
                  className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Trước
                </button>
                <button
                  onClick={handleNextItem}
                  disabled={currentItemIndex === dataItems.length - 1}
                  className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Tiếp →
                </button>
              </div>
            </div>
          </div>

          {/* Image Container */}
          <div className="flex-1 p-6 overflow-auto">
            <div className="relative inline-block max-w-full">
              {/* Always render img to maintain layout size */}
              <img
                ref={imgRef}
                src={currentItem.imageUrl}
                alt={currentItem.filename}
                onLoad={() => {
                  if (imgRef.current) {
                    setImgSize({
                      width: imgRef.current.offsetWidth,
                      height: imgRef.current.offsetHeight,
                    });
                  }
                }}
                className="max-w-full h-auto border border-gray-300 rounded-lg shadow-lg"
                style={{
                  visibility:
                    annotationType === "bounding_box" ? "hidden" : "visible",
                }}
              />
              {/* Canvas overlays img exactly when in bounding_box mode */}
              {annotationType === "bounding_box" && (
                <div className="absolute inset-0">
                  <BoundingBoxCanvas
                    imageUrl={currentItem.imageUrl}
                    boundingBoxes={boundingBoxes || []}
                    currentItemId={currentItem.id}
                    selectedBoxId={selectedBoxId}
                    containerWidth={imgSize.width}
                    containerHeight={imgSize.height}
                    onBoxesChange={(updatedBoxesFullArray) => {
                      dispatch(setBoundingBoxes(updatedBoxesFullArray));
                    }}
                    onBoxSelect={(boxId) => {
                      dispatch(setSelectedBoxId(boxId));
                    }}
                    labelSchema={labelSchema}
                    isDrawing={true}
                    onDrawingChange={() => {}}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t border-gray-200 px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Ảnh {currentItemIndex + 1} / {dataItems.length}
                </span>
              </div>
              <div className="flex space-x-3">
                {annotationType === "classification" && (
                  <button
                    onClick={handleClearSelection}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Xóa lựa chọn
                  </button>
                )}
                <button
                  onClick={handleSubmitAnnotation}
                  disabled={!annotationType}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Nộp & Tiếp theo
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Annotation Controls */}
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
          {/* Annotation Type Selector - Always visible */}
          <div className="border-b border-gray-200 p-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Chọn kiểu gán nhãn
            </h3>

            <div className="space-y-2">
              <label
                className={`flex items-center ${isTypeLocked && annotationType !== "classification" ? "opacity-50" : ""}`}
              >
                <input
                  type="radio"
                  name="annotationType"
                  value="classification"
                  checked={annotationType === "classification"}
                  onChange={(e) => handleAnnotationTypeChange(e.target.value)}
                  disabled={isTypeLocked && annotationType !== "classification"}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium">Phân loại ảnh</div>
                  <div className="text-sm text-gray-500">
                    Gán nhãn cho toàn bộ ảnh
                  </div>
                </div>
              </label>
              <label
                className={`flex items-center ${isTypeLocked && annotationType !== "bounding_box" ? "opacity-50" : ""}`}
              >
                <input
                  type="radio"
                  name="annotationType"
                  value="bounding_box"
                  checked={annotationType === "bounding_box"}
                  onChange={(e) => handleAnnotationTypeChange(e.target.value)}
                  disabled={isTypeLocked && annotationType !== "bounding_box"}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium">Phát hiện đối tượng</div>
                  <div className="text-sm text-gray-500">
                    Vẽ khung bao quanh đối tượng trong ảnh
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Classification Labels - Only show when classification is selected */}
          {annotationType === "classification" && (
            <div className="flex-1 p-4 overflow-auto">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Chọn nhãn
              </h3>
              <div className="space-y-6">
                {labelSchema.map((schema) => (
                  <div key={schema.id}>
                    <h4 className="font-medium text-gray-700 mb-2">
                      {schema.name}
                    </h4>
                    <div className="space-y-2">
                      {schema.labels.map((label) => {
                        const isSelected = selectedLabels.some(
                          (item) => item.labelId === label.id,
                        );
                        return (
                          <button
                            key={label.id}
                            onClick={() =>
                              handleLabelSelect(schema.id, label.id)
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                              isSelected
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                            }`}
                          >
                            <div className="flex items-center">
                              <div
                                className="w-3 h-3 rounded-full mr-2"
                                style={{ backgroundColor: label.color }}
                              />
                              {label.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bounding Box Instructions - Only show when bounding box is selected */}
          {annotationType === "bounding_box" && (
            <div className="flex-1 p-4 overflow-auto">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Phát hiện đối tượng
              </h3>

              {/* Current Boxes */}
              <BoundingBoxPanel
                currentItem={currentItem}
                boundingBoxes={boundingBoxes}
                onDeleteBox={handleBoundingBoxDelete}
                labelSchema={labelSchema}
              />

              {/* Available Labels for Bounding Boxes */}
              <div className="mt-6">
                <h4 className="font-medium text-gray-700 mb-2">
                  Nhãn có sẵn
                </h4>
                <div className="space-y-2">
                  {labelSchema.map((schema) => (
                    <div key={schema.id}>
                      <h5 className="text-sm font-medium text-gray-600 mb-1">
                        {schema.name}
                      </h5>
                      <div className="flex flex-wrap gap-1">
                        {schema.labels.map((label) => (
                          <span
                            key={label.id}
                            className="px-2 py-1 text-xs rounded-full text-white"
                            style={{ backgroundColor: label.color }}
                          >
                            {label.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Show instruction when no annotation type selected */}
          {!annotationType && (
            <div className="flex-1 p-4 flex items-center justify-center">
              <p className="text-sm text-gray-400">
                Chọn kiểu gán nhãn để bắt đầu
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnifiedAnnotationPage;
