import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  initTaskReview,
  setItemDecision,
  setItemComment,
  setTaskCurrentIndex,
  clearTaskReview,
  selectTaskItems,
  selectTaskDecisions,
  selectTaskCurrentIndex,
} from "../../../feature/reviewer/reviewerSlice";
import {
  fetchProjectDetailRequest,
  fetchDatasetFilesRequest,
  clearDatasetFiles,
} from "../../../feature/project/projectSlice";
import {
  fetchTaskById,
  fetchPendingAnnotationsByProject,
} from "../../../feature/reviewer/reviewerAPI";
import ReviewImagePanel from "./components/ReviewImagePanel/ReviewImagePanel";
import AnnotationInfoPanel from "./components/AnnotationInfoPanel";
import DecisionPanel from "./components/DecisionPanel";
import ReviewNavigation from "./components/ReviewNavigation";

const REJECT_REASONS = [
  "Incorrect label",
  "Incorrect bounding box position or size",
  "Missing important label",
  "Image is blurry / low quality",
  "Duplicate annotation",
  "Not following labeling guidelines",
  "Other",
];

const BOX_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const mapSchemaType = (type) => {
  if ((type || "").toUpperCase() === "BOUNDING_BOX") return "bounding_box";
  return "classification";
};

const mapSchemaNameToType = (schemaName = "") => {
  const value = schemaName.toLowerCase();
  if (value.includes("bounding") || value.includes("bbox")) {
    return "bounding_box";
  }
  return "classification";
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const buildLabelLookup = (labelsMap = {}) => {
  const byId = new Map();
  const byName = new Map();
  Object.values(labelsMap)
    .flat()
    .forEach((label) => {
      if (label?.id !== undefined && label?.id !== null) {
        byId.set(String(label.id), label);
      }
      if (label?.labelName) {
        byName.set(String(label.labelName).toLowerCase(), label);
      }
    });
  return { byId, byName };
};

const resolveLabelName = (value, labelById, labelByName) => {
  if (!value) return null;

  if (typeof value === "string") {
    const found = labelByName.get(value.toLowerCase());
    return found?.labelName || value;
  }

  const labelId = value.labelId ?? value.id;
  if (labelId !== undefined && labelId !== null) {
    const found = labelById.get(String(labelId));
    if (found?.labelName) return found.labelName;
  }

  const rawName = value.labelName || value.label || value.name;
  if (!rawName) return null;
  const foundByName = labelByName.get(String(rawName).toLowerCase());
  return foundByName?.labelName || rawName;
};

const parseAnnotationResult = (
  annotation,
  labelById,
  labelByName,
  defaultType = "classification",
) => {
  const resultData = annotation?.resultData || {};
  const rawType = (resultData.type || "").toLowerCase();

  const isBoundingBox =
    rawType === "bounding_box" ||
    Array.isArray(resultData.boxes) ||
    (resultData.x !== undefined &&
      resultData.y !== undefined &&
      resultData.width !== undefined &&
      resultData.height !== undefined);

  if (isBoundingBox) {
    const boxesSource = Array.isArray(resultData.boxes)
      ? resultData.boxes
      : [resultData];

    const boundingBoxes = boxesSource.map((box, idx) => ({
      id: `${annotation.annotationId || annotation.id || "ann"}-${idx}`,
      label: resolveLabelName(box, labelById, labelByName) || `Box ${idx + 1}`,
      x: toNumber(box?.x),
      y: toNumber(box?.y),
      width: toNumber(box?.width),
      height: toNumber(box?.height),
    }));

    return {
      annotationType: "bounding_box",
      selectedLabels: [],
      boundingBoxes,
    };
  }

  const labels = [];
  if (Array.isArray(resultData.labels)) {
    resultData.labels.forEach((labelEntry) => {
      const labelName = resolveLabelName(labelEntry, labelById, labelByName);
      if (labelName) labels.push(labelName);
    });
  } else {
    const labelName = resolveLabelName(resultData, labelById, labelByName);
    if (labelName) labels.push(labelName);
  }

  return {
    annotationType: defaultType,
    selectedLabels: labels,
    boundingBoxes: [],
  };
};

function ReviewDetailPage() {
  const { taskId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const items = useSelector(selectTaskItems(taskId));
  const decisions = useSelector(selectTaskDecisions(taskId));
  const currentIndex = useSelector(selectTaskCurrentIndex(taskId));

  const { projectDetail } = useSelector((state) => state.project);
  const { fileItems, filesLoading, filesError } = useSelector(
    (state) => state.project.managerDatasets,
  );

  const [comment, setComment] = useState("");
  const [selectedReason, setSelectedReason] = useState("");
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [submitted, setSubmitted] = useState(false);
  const [submitSummary, setSubmitSummary] = useState({ approved: 0, rejected: 0 });

  const [metaLoading, setMetaLoading] = useState(false);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [pendingAnnotations, setPendingAnnotations] = useState([]);

  const [taskMeta, setTaskMeta] = useState({
    projectId: location.state?.projectId || null,
    datasetId: location.state?.datasetId || null,
    labelSchemaId: location.state?.labelSchemaId || null,
    labelSchemaName: location.state?.labelSchemaName || "",
    projectName: location.state?.projectName || "",
    datasetName: location.state?.datasetName || "",
    taskStatus: location.state?.taskStatus || null,
  });

  const { byId: labelById, byName: labelByName } = useMemo(
    () => buildLabelLookup(projectDetail.labelsMap || {}),
    [projectDetail.labelsMap],
  );

  const defaultAnnotationType = useMemo(() => {
    const schemaById = (projectDetail.schemas || []).find(
      (schema) => String(schema.id) === String(taskMeta.labelSchemaId),
    );
    if (schemaById) return mapSchemaType(schemaById.annotationType);
    return mapSchemaNameToType(taskMeta.labelSchemaName);
  }, [projectDetail.schemas, taskMeta.labelSchemaId, taskMeta.labelSchemaName]);

  const activeDatasetId = taskMeta.datasetId || projectDetail.datasets?.[0]?.id || null;
  const displayProjectName =
    taskMeta.projectName || projectDetail.project?.name || `Task #${taskId}`;
  const normalizedTaskStatus = String(taskMeta.taskStatus || "").toUpperCase();
  const isReadOnlyReview =
    location.state?.readOnly === true ||
    (normalizedTaskStatus !== "" && normalizedTaskStatus !== "SUBMITTED");

  useEffect(() => {
    let isMounted = true;

    const loadTaskMeta = async () => {
      if (taskMeta.projectId && taskMeta.datasetId) return;

      setMetaLoading(true);
      setApiError(null);
      try {
        const task = await fetchTaskById(taskId);
        if (!isMounted || !task) return;

        setTaskMeta((prev) => ({
          projectId: prev.projectId || task.projectId || null,
          datasetId: prev.datasetId || task.datasetId || null,
          labelSchemaId: prev.labelSchemaId || task.labelSchemaId || null,
          labelSchemaName: prev.labelSchemaName || task.labelSchemaName || "",
          projectName: prev.projectName || task.projectName || "",
          datasetName: prev.datasetName || task.datasetName || "",
          taskStatus: prev.taskStatus || task.status || null,
        }));
      } catch (error) {
        if (!isMounted) return;
        setApiError(
          error.response?.data?.message || error.message || "Failed to load task detail",
        );
      } finally {
        if (isMounted) setMetaLoading(false);
      }
    };

    loadTaskMeta();

    return () => {
      isMounted = false;
    };
  }, [taskId, taskMeta.projectId, taskMeta.datasetId]);

  useEffect(() => {
    if (!taskMeta.projectId) return;
    dispatch(fetchProjectDetailRequest({ projectId: taskMeta.projectId }));
  }, [dispatch, taskMeta.projectId]);

  useEffect(() => {
    if (!activeDatasetId) return;
    dispatch(fetchDatasetFilesRequest({ datasetId: activeDatasetId }));
  }, [dispatch, activeDatasetId]);

  useEffect(() => {
    let isMounted = true;

    const loadPendingAnnotations = async () => {
      if (!taskMeta.projectId) return;

      setPendingLoading(true);
      setApiError(null);
      try {
        const data = await fetchPendingAnnotationsByProject(taskMeta.projectId);
        if (!isMounted) return;
        setPendingAnnotations(Array.isArray(data) ? data : []);
      } catch (error) {
        if (!isMounted) return;
        setApiError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load pending annotations",
        );
      } finally {
        if (isMounted) setPendingLoading(false);
      }
    };

    loadPendingAnnotations();

    return () => {
      isMounted = false;
    };
  }, [taskMeta.projectId]);

  useEffect(() => {
    if (metaLoading || pendingLoading || projectDetail.loading || filesLoading) return;

    const files = fileItems || [];
    const fileMap = new Map(files.map((file) => [String(file.id), file]));
    const fileIdSet = new Set(fileMap.keys());

    const pendingInDataset = pendingAnnotations.filter((annotation) =>
      fileIdSet.has(String(annotation.dataItemId)),
    );

    const sourceAnnotations =
      pendingInDataset.length > 0 ? pendingInDataset : pendingAnnotations;

    const hydratedFromAnnotations = sourceAnnotations.map((annotation) => {
      const parsed = parseAnnotationResult(
        annotation,
        labelById,
        labelByName,
        defaultAnnotationType,
      );
      const file = fileMap.get(String(annotation.dataItemId));

      return {
        id: annotation.annotationId || annotation.dataItemId,
        dataItemId: annotation.dataItemId,
        annotationId: annotation.annotationId,
        imageUrl: file?.fileUrl || annotation.dataItemFileUrl || "",
        filename:
          file?.fileName || annotation.dataItemFileName || `item-${annotation.dataItemId}`,
        annotationType: parsed.annotationType,
        selectedLabels: parsed.selectedLabels,
        boundingBoxes: parsed.boundingBoxes,
      };
    });

    const hydratedItems =
      hydratedFromAnnotations.length > 0
        ? hydratedFromAnnotations
        : files.map((file) => ({
            id: file.id,
            dataItemId: file.id,
            annotationId: null,
            imageUrl: file.fileUrl,
            filename: file.fileName || `file-${file.id}`,
            annotationType: defaultAnnotationType,
            selectedLabels: [],
            boundingBoxes: [],
          }));

    dispatch(initTaskReview({ taskId, items: hydratedItems }));
  }, [
    dispatch,
    taskId,
    fileItems,
    filesLoading,
    labelById,
    labelByName,
    defaultAnnotationType,
    pendingAnnotations,
    pendingLoading,
    projectDetail.loading,
    metaLoading,
  ]);

  useEffect(() => {
    return () => {
      dispatch(clearDatasetFiles());
    };
  }, [dispatch]);

  const currentItem = items[currentIndex];

  useEffect(() => {
    if (currentItem && decisions[currentItem.id] !== undefined) {
      const saved = decisions[currentItem.id]?.comment || "";
      if (saved === "") {
        setSelectedReason("");
        setComment("");
      } else if (REJECT_REASONS.slice(0, -1).includes(saved)) {
        setSelectedReason(saved);
        setComment("");
      } else {
        setSelectedReason("Other");
        setComment(saved);
      }
    }
  }, [currentIndex, currentItem?.id]); // eslint-disable-line

  const handleDecision = (decision) => {
    if (isReadOnlyReview) return;
    if (!currentItem) return;
    dispatch(setItemDecision({ taskId, itemId: currentItem.id, decision }));
  };

  const handleReasonSelect = (reason) => {
    if (isReadOnlyReview) return;
    setSelectedReason(reason);
    setComment("");
    if (currentItem) {
      dispatch(
        setItemComment({
          taskId,
          itemId: currentItem.id,
          comment: reason !== "Other" ? reason : "",
        }),
      );
    }
  };

  const handleCommentChange = (val) => {
    if (isReadOnlyReview) return;
    setComment(val);
    if (currentItem) {
      dispatch(setItemComment({ taskId, itemId: currentItem.id, comment: val }));
    }
  };

  const handleNavigate = (newIndex) => {
    dispatch(setTaskCurrentIndex({ taskId, index: newIndex }));
  };

  const handleSubmitAll = () => {
    if (isReadOnlyReview) return;
    const vals = Object.values(decisions);
    const approved = vals.filter((d) => d.decision === "approve").length;
    const rejected = vals.filter((d) => d.decision === "reject").length;
    setSubmitSummary({ approved, rejected });
    dispatch(clearTaskReview({ taskId }));
    setSubmitted(true);
    setTimeout(() => navigate("/reviewer/queue"), 1500);
  };

  const decisionValues = Object.values(decisions);
  const reviewedCount = decisionValues.filter((d) => d.decision !== null).length;
  const approvedCount = decisionValues.filter((d) => d.decision === "approve").length;
  const rejectedCount = decisionValues.filter((d) => d.decision === "reject").length;
  const allReviewed = items.length > 0 && reviewedCount === items.length;

  const loading = metaLoading || pendingLoading || projectDetail.loading || filesLoading;
  const pageError = apiError || projectDetail.error || filesError;

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-100 text-center">
          <div className="text-5xl mb-4">OK</div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Review results submitted!</h2>
          <p className="text-slate-500 text-sm">
            Approved {submitSummary.approved} - Rejected {submitSummary.rejected}
          </p>
          <p className="text-slate-400 text-xs mt-2">Redirecting to queue...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500 mx-auto" />
          <p className="text-slate-500 mt-3">Loading review data...</p>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{pageError}</p>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-400">No review items found for this task.</p>
      </div>
    );
  }

  const currentDecision = decisions[currentItem.id];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Review Task #{taskId} - {displayProjectName}</h1>
          <p className="text-sm text-slate-500">
            Image {currentIndex + 1}/{items.length} -
            <span className="text-emerald-600"> {approvedCount} approved</span> -
            <span className="text-rose-600"> {rejectedCount} rejected</span> -
            <span className="text-amber-600"> {items.length - reviewedCount} not reviewed</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Mode: {isReadOnlyReview ? "View only" : "Review"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Dataset: {taskMeta.datasetName || projectDetail.datasets?.[0]?.name || "N/A"} - Guidelines: {projectDetail.guidelines?.length || 0}
          </p>
        </div>

        <div className="flex-1 min-w-40 max-w-xs">
          <div className="flex gap-0.5 h-2 rounded-full overflow-hidden bg-slate-100">
            {items.map((item) => {
              const d = decisions[item.id]?.decision;
              return (
                <div
                  key={item.id}
                  className={`flex-1 transition-all ${
                    d === "approve"
                      ? "bg-emerald-500"
                      : d === "reject"
                        ? "bg-rose-500"
                        : "bg-slate-200"
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-1 text-right">
            {reviewedCount}/{items.length} reviewed
          </p>
        </div>

        <button
          onClick={() => navigate("/reviewer/queue")}
          className="text-sm text-slate-500 hover:text-slate-700 font-medium"
        >
          Back
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ReviewImagePanel
          item={currentItem}
          imgSize={imgSize}
          onImgLoad={setImgSize}
          boxColors={BOX_COLORS}
        />

        <div className="flex flex-col gap-4">
          <AnnotationInfoPanel item={currentItem} boxColors={BOX_COLORS} />

          <DecisionPanel
            currentDecision={currentDecision}
            selectedReason={selectedReason}
            comment={comment}
            rejectReasons={REJECT_REASONS}
            onDecision={handleDecision}
            onReasonSelect={handleReasonSelect}
            onCommentChange={handleCommentChange}
            readOnly={isReadOnlyReview}
          />

          <ReviewNavigation
            items={items}
            decisions={decisions}
            currentIndex={currentIndex}
            allReviewed={allReviewed}
            approvedCount={approvedCount}
            rejectedCount={rejectedCount}
            onNavigate={handleNavigate}
            onSubmit={handleSubmitAll}
            readOnly={isReadOnlyReview}
          />
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;
