import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  selectCurrentItem,
  selectCurrentItemIndex,
  selectDataItems,
  selectAnnotationType,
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
  setCurrentItemIndex,
  addAnnotation,
  setAnnotations,
} from "../../../feature/annotator/annotatorSlice";
import AnnotationPageHeader from "./components/AnnotationPageHeader";

// TODO: thay bằng API call thực tế
const mockDataItems = [
  {
    id: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1546026423-cc4642628d2b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "cats_and_dogs_1.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "street_scene_2.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 3,
    imageUrl:
      "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "food_items_3.jpg",
    status: "completed",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 4,
    imageUrl:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "mountain_landscape_4.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "office_workspace_5.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 6,
    imageUrl:
      "https://images.unsplash.com/photo-1493770348161-369560ae357d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "breakfast_table_6.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 7,
    imageUrl:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "dogs_in_park_7.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 8,
    imageUrl:
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "city_traffic_8.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 9,
    imageUrl:
      "https://images.unsplash.com/photo-1574158622682-e40e69881006?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "cats_playing_9.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
  },
  {
    id: 10,
    imageUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    filename: "person_working_10.jpg",
    status: "pending",
    annotationType: "",
    selectedLabels: [],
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
import ImageNavBar from "./components/ImageNavBar";
import ImageContainer from "./components/ImageContainer/ImageContainer";
import AnnotationActionBar from "./components/AnnotationActionBar";
import AnnotationSidebar from "./components/AnnotationSidebar/AnnotationSidebar";

// localStorage helpers
const loadFromStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const UnifiedAnnotationPage = () => {
  const dispatch = useDispatch();
  const { taskId } = useParams();

  // localStorage keys scoped per task
  const STORAGE_KEYS = {
    boxes: `snaplabel_boxes_${taskId}`,
    annotations: `snaplabel_annotations_${taskId}`,
    labeledItems: `snaplabel_labeled_items_${taskId}`,
  };

  const imgRef = useRef(null);
  const hasInitialized = useRef(false);
  const [imgSize, setImgSize] = useState({ width: 800, height: 600 });

  const currentItem = useSelector(selectCurrentItem);
  const currentItemIndex = useSelector(selectCurrentItemIndex);
  const dataItems = useSelector(selectDataItems);
  const annotationType = useSelector(selectAnnotationType);
  const selectedLabels = useSelector(selectSelectedLabels);
  const labelSchema = useSelector(selectLabelSchema);
  const progress = useSelector(selectProgress);
  const annotations = useSelector(selectAnnotations);

  // boundingBoxes và selectedBoxId chỉ lưu local + localStorage, không dùng Redux
  const [boundingBoxes, setBoundingBoxesLocal] = useState([]);
  const [selectedBoxId, setSelectedBoxIdLocal] = useState(null);

  const updateBoundingBoxes = (newBoxes) => {
    setBoundingBoxesLocal(newBoxes);
    if (newBoxes.length === 0) {
      localStorage.removeItem(`snaplabel_boxes_${taskId}`);
    } else {
      saveToStorage(`snaplabel_boxes_${taskId}`, newBoxes);
    }
  };

  // Khởi tạo: ưu tiên load từ localStorage, fallback về mock data
  useEffect(() => {
    if (dataItems.length > 0) return;

    // Load saved boxes, annotations và labeled items từ localStorage
    const savedBoxes = loadFromStorage(STORAGE_KEYS.boxes, []);
    const savedAnnotations = loadFromStorage(STORAGE_KEYS.annotations, []);
    const savedLabeledItems = loadFromStorage(STORAGE_KEYS.labeledItems, []);

    const items = mockDataItems.map((item) => {
      const saved = savedLabeledItems.find((s) => s.id === item.id);
      return {
        ...item,
        annotationType: saved?.annotationType || "",
        selectedLabels: saved?.selectedLabels || [],
      };
    });

    dispatch(setDataItems(items));
    dispatch(setLabelSchema(mockLabelSchema));
    dispatch(setCurrentItem(items[0]));
    dispatch(setCurrentItemIndex(0));
    dispatch(setAnnotationType(items[0].annotationType || ""));

    if (savedBoxes.length > 0) setBoundingBoxesLocal(savedBoxes);
    if (savedAnnotations.length > 0) dispatch(setAnnotations(savedAnnotations));
    hasInitialized.current = true;
  }, [dispatch, taskId]); // eslint-disable-line

  // Lưu annotations vào localStorage (chỉ sau khi init xong)
  useEffect(() => {
    if (!hasInitialized.current) return;
    if (annotations.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.annotations);
    } else {
      saveToStorage(STORAGE_KEYS.annotations, annotations);
    }
  }, [annotations]); // eslint-disable-line

  // Lưu item đã gán nhãn vào localStorage; xóa item khi không còn nhãn nào
  useEffect(() => {
    if (!hasInitialized.current) return;
    const labeled = dataItems
      .filter((item) => item.annotationType || item.selectedLabels?.length > 0)
      .map(({ id, annotationType, selectedLabels }) => ({
        id,
        annotationType,
        selectedLabels,
      }));
    if (labeled.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.labeledItems);
    } else {
      saveToStorage(STORAGE_KEYS.labeledItems, labeled);
    }
  }, [dataItems]); // eslint-disable-line

  // Sync annotationType + selectedLabels khi chuyá»ƒn áº£nh
  useEffect(() => {
    if (dataItems.length === 0) return;
    const targetItem = dataItems[currentItemIndex] || dataItems[0];
    let typeToSet = targetItem.annotationType || "";
    if (typeToSet === "classification") {
      if (!targetItem.selectedLabels?.length) typeToSet = "";
    } else if (typeToSet === "bounding_box") {
      if (!boundingBoxes.some((box) => box.itemId === targetItem.id))
        typeToSet = "";
    }
    dispatch(setCurrentItem(targetItem));
    dispatch(setAnnotationType(typeToSet));
    dispatch(clearSelectedLabels());
    if (
      typeToSet === "classification" &&
      targetItem.selectedLabels?.length > 0
    ) {
      targetItem.selectedLabels.forEach((label) =>
        dispatch(addSelectedLabel(label)),
      );
    }
  }, [currentItemIndex, dataItems.length]); // eslint-disable-line

  // --- Handlers ---
  const handleAnnotationTypeChange = (type) => {
    dispatch(setAnnotationType(type));
    dispatch(clearSelectedLabels());
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, annotationType: type, selectedLabels: [] }
              : item,
          ),
        ),
      );
    }
  };

  const handleLabelSelect = (schemaId, labelId) => {
    const schema = labelSchema.find((s) => s.id === schemaId);
    if (!schema) return;
    let newSelected;
    if (schema.type === "single_select") {
      const filtered = selectedLabels.filter((i) => i.schemaId !== schemaId);
      dispatch(clearSelectedLabels());
      filtered.forEach((i) => dispatch(addSelectedLabel(i)));
      dispatch(addSelectedLabel({ schemaId, labelId }));
      newSelected = [...filtered, { schemaId, labelId }];
    } else {
      const exists = selectedLabels.find((i) => i.labelId === labelId);
      if (exists) {
        dispatch(removeSelectedLabel(labelId));
        newSelected = selectedLabels.filter((i) => i.labelId !== labelId);
      } else {
        dispatch(addSelectedLabel({ schemaId, labelId }));
        newSelected = [...selectedLabels, { schemaId, labelId }];
      }
    }
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, selectedLabels: newSelected }
              : item,
          ),
        ),
      );
    }
  };

  const handleBoundingBoxDelete = (boxId) => {
    updateBoundingBoxes(boundingBoxes.filter((b) => b.id !== boxId));
  };

  const handleClearSelection = () => {
    dispatch(clearSelectedLabels());
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id ? { ...item, selectedLabels: [] } : item,
          ),
        ),
      );
    }
  };

  const saveCurrentItemState = () => {
    if (currentItem) {
      dispatch(
        setDataItems(
          dataItems.map((item) =>
            item.id === currentItem.id
              ? { ...item, annotationType, selectedLabels }
              : item,
          ),
        ),
      );
    }
  };

  const handlePreviousItem = () => {
    saveCurrentItemState();
    dispatch(previousItem());
  };

  const handleNextItem = () => {
    saveCurrentItemState();
    dispatch(nextItem());
  };

  const handleSubmitAnnotation = () => {
    if (!annotationType) return alert("Vui lÃ²ng chá»n kiá»ƒu gÃ¡n nhÃ£n");
    if (annotationType === "classification" && selectedLabels.length === 0)
      return alert("Vui lÃ²ng chá»n Ã­t nháº¥t má»™t nhÃ£n");
    const currentItemBoxes = boundingBoxes.filter(
      (box) => box.itemId === currentItem.id,
    );
    if (annotationType === "bounding_box" && currentItemBoxes.length === 0)
      return alert("Vui lÃ²ng váº½ Ã­t nháº¥t má»™t bounding box");

    dispatch(
      addAnnotation({
        id: Date.now(),
        itemId: currentItem.id,
        annotationType,
        labels: annotationType === "classification" ? selectedLabels : [],
        boundingBoxes:
          annotationType === "bounding_box" ? currentItemBoxes : [],
        timestamp: new Date().toISOString(),
      }),
    );

    if (currentItemIndex < dataItems.length - 1) handleNextItem();
    else alert("ÄÃ£ hoÃ n thÃ nh táº¥t cáº£ áº£nh!");
  };

  // --- Derived ---
  const currentItemBoxes = currentItem
    ? boundingBoxes.filter((box) => box.itemId === currentItem.id)
    : [];
  const isTypeLocked = currentItemBoxes.length > 0 || selectedLabels.length > 0;
  const annotatedCount = new Set([
    ...annotations.map((a) => a.itemId),
    ...dataItems
      .filter(
        (item) =>
          item.selectedLabels?.length > 0 ||
          boundingBoxes.some((box) => box.itemId === item.id),
      )
      .map((item) => item.id),
  ]).size;

  if (!currentItem) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-gray-600">Äang táº£i task gÃ¡n nhÃ£n...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      <AnnotationPageHeader
        taskId={taskId}
        annotatedCount={annotatedCount}
        totalCount={dataItems.length}
        progress={progress}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Main area */}
        <div className="flex-1 flex flex-col bg-white">
          <ImageNavBar
            filename={currentItem.filename}
            currentIndex={currentItemIndex}
            totalCount={dataItems.length}
            onPrevious={handlePreviousItem}
            onNext={handleNextItem}
          />

          <ImageContainer
            item={currentItem}
            imgRef={imgRef}
            annotationType={annotationType}
            imgSize={imgSize}
            onImgLoad={() => {
              if (imgRef.current) {
                setImgSize({
                  width: imgRef.current.offsetWidth,
                  height: imgRef.current.offsetHeight,
                });
              }
            }}
            boundingBoxes={boundingBoxes}
            selectedBoxId={selectedBoxId}
            labelSchema={labelSchema}
            onBoxesChange={updateBoundingBoxes}
            onBoxSelect={setSelectedBoxIdLocal}
          />

          <AnnotationActionBar
            currentIndex={currentItemIndex}
            totalCount={dataItems.length}
            annotationType={annotationType}
            isAllDone={annotatedCount >= dataItems.length}
            onClear={handleClearSelection}
            onSubmit={handleSubmitAnnotation}
          />
        </div>

        {/* Sidebar */}
        <AnnotationSidebar
          annotationType={annotationType}
          isTypeLocked={isTypeLocked}
          labelSchema={labelSchema}
          selectedLabels={selectedLabels}
          currentItem={currentItem}
          boundingBoxes={boundingBoxes}
          onTypeChange={handleAnnotationTypeChange}
          onLabelSelect={handleLabelSelect}
          onDeleteBox={handleBoundingBoxDelete}
          onBoxesChange={updateBoundingBoxes}
        />
      </div>
    </div>
  );
};

export default UnifiedAnnotationPage;
