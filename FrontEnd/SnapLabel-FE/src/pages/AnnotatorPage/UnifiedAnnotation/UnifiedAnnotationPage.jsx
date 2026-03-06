import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useLocation } from "react-router-dom";
import {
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
  resetAnnotator,
  fetchMyAnnotationsRequest,
  clearMyAnnotations,
} from "../../../feature/annotator/annotatorSlice";
import {
  fetchDatasetFilesRequest,
  fetchProjectDetailRequest,
  clearDatasetFiles,
} from "../../../feature/project/projectSlice";
import AnnotationPageHeader from "./components/AnnotationPageHeader";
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
  const location = useLocation();
  const readOnly = location.state?.readOnly || false;
  const projectId = location.state?.projectId || null;
  const datasetId = location.state?.datasetId || null;

  // localStorage keys scoped per task
  const STORAGE_KEYS = {
    boxes: `snaplabel_boxes_${taskId}`,
    annotations: `snaplabel_annotations_${taskId}`,
    labeledItems: `snaplabel_labeled_items_${taskId}`,
  };

  const imgRef = useRef(null);
  const hasInitialized = useRef(false);
  const [imgSize, setImgSize] = useState({ width: 800, height: 600 });
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const {
    currentItem,
    currentItemIndex,
    dataItems,
    annotationType,
    selectedLabels,
    labelSchema,
    annotations,
    myAnnotations,
    myAnnotationsLoading,
  } = useSelector((state) => state.annotator);

  const { projectDetail } = useSelector((state) => state.project);
  const { fileItems, filesLoading } = useSelector(
    (state) => state.project.managerDatasets,
  );

  // boundingBoxes và selectedBoxId chỉ lưu local + localStorage, không dùng Redux
  const [boundingBoxes, setBoundingBoxesLocal] = useState([]);
  const [selectedBoxId, setSelectedBoxIdLocal] = useState(null);

  const progress =
    dataItems.length === 0
      ? 0
      : (() => {
          const annotatedIds = new Set([
            ...annotations.map((a) => a.itemId),
            ...dataItems
              .filter(
                (item) =>
                  (item.selectedLabels && item.selectedLabels.length > 0) ||
                  boundingBoxes.some((box) => box.itemId === item.id),
              )
              .map((item) => item.id),
          ]);
          return Math.round((annotatedIds.size / dataItems.length) * 100);
        })();

  // Lưu progress vào localStorage mỗi khi annotations / dataItems / boundingBoxes thay đổi
  useEffect(() => {
    if (readOnly) return;
    if (dataItems.length === 0) return;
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
    saveToStorage(`snaplabel_progress_${taskId}`, {
      completedItems: annotatedCount,
      itemsCount: dataItems.length,
    });
  }, [annotations, dataItems, boundingBoxes]); // eslint-disable-line

  const updateBoundingBoxes = (newBoxes) => {
    setBoundingBoxesLocal(newBoxes);
    if (readOnly) return;
    if (newBoxes.length === 0) {
      localStorage.removeItem(`snaplabel_boxes_${taskId}`);
    } else {
      saveToStorage(`snaplabel_boxes_${taskId}`, newBoxes);
    }
  };

  // Nếu projects chưa load, fetch lại
  useEffect(() => {
    if (projectId) {
      dispatch(fetchProjectDetailRequest({ projectId }));
      if (readOnly) {
        dispatch(fetchMyAnnotationsRequest({ projectId }));
      }
    }
    // Cleanup khi rời trang: clear data để lần sau vào project khác load lại đúng
    return () => {
      dispatch(resetAnnotator());
      dispatch(clearDatasetFiles());
      dispatch(clearMyAnnotations());
    };
  }, []); // eslint-disable-line

  // Khi projectDetail đã load xong, fetch dataset files (chỉ ở chế độ chỉnh sửa)
  useEffect(() => {
    if (readOnly) return;
    if (fileItems.length > 0 || filesLoading) return;
    if (projectDetail.loading) return;
    const dsId = datasetId || projectDetail.datasets?.[0]?.id;
    if (dsId) {
      dispatch(fetchDatasetFilesRequest({ datasetId: dsId }));
    }
  }, [projectDetail.loading, projectDetail.datasets]); // eslint-disable-line

  // Khởi tạo dataItems từ fileItems (Redux) và labelSchemas từ project
  useEffect(() => {
    if (dataItems.length > 0) return;
    if (readOnly) {
      // Chế độ xem lại: chờ myAnnotations + projectDetail load xong
      if (myAnnotationsLoading || projectDetail.loading) return;
      if (myAnnotations.length === 0) return;
    } else {
      // Chế độ chỉnh sửa: chờ fileItems từ dataset
      if (fileItems.length === 0) return;
    }

    const loadData = async () => {
      setApiLoading(true);
      setApiError(null);
      try {
        // Dùng fileItems từ Redux (chỉ chế độ chỉnh sửa) hoặc myAnnotations (chế độ xem lại)
        const items = readOnly
          ? myAnnotations.map((annot) => ({
              id: annot.dataItemId,
              imageUrl: annot.dataItemFileUrl,
              filename: annot.dataItemFileName || `file-${annot.dataItemId}`,
              status: "pending",
              annotationType: "",
              selectedLabels: [],
            }))
          : fileItems.map((file) => ({
              id: file.id,
              imageUrl: file.fileUrl,
              filename: file.fileName || `file-${file.id}`,
              status: "pending",
              annotationType: "",
              selectedLabels: [],
            }));

        // Dùng labelSchemas từ projectDetail (schemas + labelsMap)
        const schemasWithLabels = (projectDetail.schemas || []).map(
          (schema) => ({
            id: schema.id,
            name: schema.schemaName,
            type: schema.annotationType?.toLowerCase() || "",
            labels: (projectDetail.labelsMap?.[schema.id] || []).map((l) => ({
              id: l.id,
              name: l.labelName,
              color: l.colorCode || "#6366f1",
              shortcutKey: l.shortcutKey,
            })),
          }),
        );

        const autoType = schemasWithLabels[0]?.type || "";

        // --- Read-only: load from Redux state ---
        if (readOnly && projectId) {
          const apiAnnotations = myAnnotations;

          const allLabels = schemasWithLabels.flatMap((s) =>
            s.labels.map((l) => ({ ...l, schemaId: s.id })),
          );

          const hydratedItems = items.map((item) => {
            const annot = apiAnnotations.find((a) => a.dataItemId === item.id);
            if (!annot) return item;
            const rd = annot.resultData || {};
            const type = rd.type;
            if (
              type === "classification" ||
              rd.labels ||
              (rd.label && type !== "bounding_box")
            ) {
              let selectedLabels = [];
              if (Array.isArray(rd.labels)) {
                selectedLabels = rd.labels
                  .map((l) => {
                    const found = allLabels.find(
                      (al) => al.id === l.labelId || al.name === l.labelName,
                    );
                    return found
                      ? { schemaId: found.schemaId, labelId: found.id }
                      : null;
                  })
                  .filter(Boolean);
              } else if (rd.label) {
                const found = allLabels.find((al) => al.name === rd.label);
                if (found)
                  selectedLabels = [
                    { schemaId: found.schemaId, labelId: found.id },
                  ];
              }
              return {
                ...item,
                annotationType: "classification",
                selectedLabels,
              };
            }
            return item;
          });

          const hydratedBoxes = [];
          apiAnnotations.forEach((annot) => {
            const item = items.find((i) => i.id === annot.dataItemId);
            if (!item) return;
            const rd = annot.resultData || {};
            if (rd.type === "bounding_box") {
              const mapBox = (box, idx) => {
                const found = allLabels.find(
                  (al) => al.id === box.labelId || al.name === box.label,
                );
                return {
                  id: `api-${annot.id}-${idx}`,
                  itemId: item.id,
                  x: box.x ?? 0,
                  y: box.y ?? 0,
                  width: box.width ?? 0,
                  height: box.height ?? 0,
                  labelId: found?.id,
                  name: found?.name || box.label || `Box ${idx + 1}`,
                  color: found?.color || box.color || "#ef4444",
                };
              };
              if (Array.isArray(rd.boxes)) {
                rd.boxes.forEach((box, idx) =>
                  hydratedBoxes.push(mapBox(box, idx)),
                );
              } else if (rd.x !== undefined) {
                hydratedBoxes.push(mapBox(rd, 0));
              }
            }
          });

          dispatch(setDataItems(hydratedItems));
          dispatch(setLabelSchema(schemasWithLabels));
          if (hydratedItems.length > 0) {
            dispatch(setCurrentItem(hydratedItems[0]));
            dispatch(setCurrentItemIndex(0));
            dispatch(
              setAnnotationType(
                autoType || hydratedItems[0].annotationType || "",
              ),
            );
          }
          if (hydratedBoxes.length > 0) setBoundingBoxesLocal(hydratedBoxes);
          hasInitialized.current = true;
          return;
        }

        // --- Normal mode: load from localStorage ---
        const savedBoxes = loadFromStorage(STORAGE_KEYS.boxes, []);
        const savedAnnotations = loadFromStorage(STORAGE_KEYS.annotations, []);
        const savedLabeledItems = loadFromStorage(
          STORAGE_KEYS.labeledItems,
          [],
        );

        const itemsWithSaved = items.map((item, _idx) => {
          const saved = savedLabeledItems.find((s) => s.id === item.id);
          return {
            ...item,
            annotationType: saved?.annotationType || "",
            selectedLabels: saved?.selectedLabels || [],
          };
        });

        dispatch(setDataItems(itemsWithSaved));
        dispatch(setLabelSchema(schemasWithLabels));
        if (itemsWithSaved.length > 0) {
          dispatch(setCurrentItem(itemsWithSaved[0]));
          dispatch(setCurrentItemIndex(0));
          dispatch(
            setAnnotationType(
              autoType || itemsWithSaved[0].annotationType || "",
            ),
          );
        }
        if (savedBoxes.length > 0) setBoundingBoxesLocal(savedBoxes);
        if (savedAnnotations.length > 0)
          dispatch(setAnnotations(savedAnnotations));
        hasInitialized.current = true;
      } catch (err) {
        setApiError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load annotation data",
        );
      } finally {
        setApiLoading(false);
      }
    };

    loadData();
  }, [fileItems, myAnnotations, myAnnotationsLoading, projectDetail.loading]); // eslint-disable-line

  // Lưu annotations vào localStorage (chỉ sau khi init xong)
  useEffect(() => {
    if (readOnly) return;
    if (!hasInitialized.current) return;
    if (annotations.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.annotations);
    } else {
      saveToStorage(STORAGE_KEYS.annotations, annotations);
    }
  }, [annotations]); // eslint-disable-line

  // Lưu item đã gán nhãn vào localStorage; xóa item khi không còn nhãn nào
  useEffect(() => {
    if (readOnly) return;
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

  // Sync annotationType + selectedLabels khi chuyển ảnh
  useEffect(() => {
    if (dataItems.length === 0) return;
    const targetItem = dataItems[currentItemIndex] || dataItems[0];

    // Type cố định từ schema (nếu có), fallback về item đã lưu
    const schemaType = labelSchema[0]?.type || "";
    const typeToSet = targetItem.annotationType || schemaType;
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

  const handleBoxLabelAssign = (boxId, labelId) => {
    const allLabels = labelSchema.flatMap((s) => s.labels);
    const label = allLabels.find((l) => l.id === labelId);
    updateBoundingBoxes(
      boundingBoxes.map((b) =>
        b.id === boxId
          ? {
              ...b,
              labelId,
              name: label?.name || b.name,
            }
          : b,
      ),
    );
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
    if (!annotationType) return alert("Please choose an annotation type");
    if (annotationType === "classification" && selectedLabels.length === 0)
      return alert("Please select at least one label");
    const currentItemBoxes = boundingBoxes.filter(
      (box) => box.itemId === currentItem.id,
    );
    if (annotationType === "bounding_box" && currentItemBoxes.length === 0)
      return alert("Please draw at least one bounding box");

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
    else alert("All images are completed!");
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

  if (apiLoading || filesLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-gray-600">Loading annotation data...</p>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-rose-500 text-lg font-medium">
            Failed to load data
          </p>
          <p className="text-gray-500 mt-2">{apiError}</p>
        </div>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-gray-600">Loading annotation task...</p>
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
            readOnly={readOnly}
          />

          <AnnotationActionBar
            currentIndex={currentItemIndex}
            totalCount={dataItems.length}
            annotationType={annotationType}
            isAllDone={annotatedCount >= dataItems.length}
            onClear={handleClearSelection}
            onSubmit={handleSubmitAnnotation}
            readOnly={readOnly}
          />
        </div>

        {/* Sidebar */}
        <AnnotationSidebar
          annotationType={annotationType}
          isTypeLocked={isTypeLocked}
          schemaAnnotationType={labelSchema[0]?.type || ""}
          labelSchema={labelSchema}
          selectedLabels={selectedLabels}
          currentItem={currentItem}
          boundingBoxes={boundingBoxes}
          selectedBoxId={selectedBoxId}
          onTypeChange={handleAnnotationTypeChange}
          onLabelSelect={handleLabelSelect}
          onDeleteBox={handleBoundingBoxDelete}
          onBoxesChange={updateBoundingBoxes}
          onBoxLabelAssign={handleBoxLabelAssign}
          readOnly={readOnly}
        />
      </div>
    </div>
  );
};

export default UnifiedAnnotationPage;
