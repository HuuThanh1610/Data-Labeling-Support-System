import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProjectDetailRequest } from "../../../feature/project/projectSlice";
import {
  fetchSubmittedAnnotations,
  submitReviewDecision,
} from "../../../feature/reviewer/reviewerAPI";
import { toast } from "react-toastify";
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

const normalizeReviewStatus = (apiStatus) => {
  const status = String(apiStatus || "").toUpperCase();
  if (status === "APPROVED") return "approved";
  if (status === "REJECTED") return "rejected";
  return "submitted";
};

const extractProjectId = (annotation) => {
  const value =
    annotation?.projectId ??
    annotation?.project?.id ??
    annotation?.task?.projectId ??
    annotation?.task?.project?.id ??
    null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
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
    return `Label #${labelId}`;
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
    const boxesSource = Array.isArray(resultData.boxes) ? resultData.boxes : [resultData];

    const boundingBoxes = boxesSource.map((box, idx) => ({
      id: `${annotation.id || "ann"}-${idx}`,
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
  const { projectId: routeProjectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const { projectDetail } = useSelector((state) => state.project);

  const [annotations, setAnnotations] = useState([]);
  const [annotationLoading, setAnnotationLoading] = useState(false);
  const [annotationError, setAnnotationError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [decisions, setDecisions] = useState({});
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });

  const stateAnnotations = useMemo(
    () => (Array.isArray(location.state?.annotations) ? location.state.annotations : []),
    [location.state],
  );

  const projectIdFromRoute = Number(routeProjectId);
  const projectIdFromState = Number(location.state?.projectId);
  const projectIdFromStateAnnotations = extractProjectId(stateAnnotations[0]);
  const projectId = Number.isFinite(projectIdFromRoute)
    ? projectIdFromRoute
    : Number.isFinite(projectIdFromState)
      ? projectIdFromState
      : projectIdFromStateAnnotations;

  useEffect(() => {
    let isMounted = true;

    const loadAnnotationsByProject = async () => {
      setAnnotationLoading(true);
      setAnnotationError(null);

      if (stateAnnotations.length > 0) {
        const sorted = [...stateAnnotations].sort(
          (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
        );
        if (!isMounted) return;
        setAnnotations(sorted);
        setDecisions((previous) => {
          const next = {};
          sorted
            .filter(
              (annotation) =>
                normalizeReviewStatus(annotation.reviewStatus || annotation.status) ===
                "submitted",
            )
            .forEach((annotation) => {
              const key = String(annotation.id);
              next[key] = previous[key] || {
                decision: null,
                selectedReason: "",
                comment: "",
              };
            });
          return next;
        });
        setAnnotationLoading(false);
        return;
      }

      if (!projectId) {
        setAnnotationError("Invalid project ID.");
        setAnnotationLoading(false);
        return;
      }

      try {
        const data = await fetchSubmittedAnnotations();
        const filtered = (data || [])
          .filter((annotation) => extractProjectId(annotation) === Number(projectId))
          .sort(
            (a, b) =>
              new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
          );

        if (!isMounted) return;
        setAnnotations(filtered);

        setDecisions((previous) => {
          const next = {};
          filtered
            .filter(
              (annotation) =>
                normalizeReviewStatus(annotation.reviewStatus || annotation.status) ===
                "submitted",
            )
            .forEach((annotation) => {
              const key = String(annotation.id);
              next[key] = previous[key] || {
                decision: null,
                selectedReason: "",
                comment: "",
              };
            });
          return next;
        });
      } catch (error) {
        if (!isMounted) return;
        setAnnotationError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load annotation detail",
        );
      } finally {
        if (isMounted) setAnnotationLoading(false);
      }
    };

    loadAnnotationsByProject();

    return () => {
      isMounted = false;
    };
  }, [projectId, stateAnnotations]);

  useEffect(() => {
    if (!projectId) return;
    dispatch(fetchProjectDetailRequest({ projectId }));
  }, [dispatch, projectId]);

  const { byId: labelById, byName: labelByName } = useMemo(
    () => buildLabelLookup(projectDetail.labelsMap || {}),
    [projectDetail.labelsMap],
  );

  const defaultAnnotationType = useMemo(() => {
    const schema = (projectDetail.schemas || [])[0];
    if (schema) return mapSchemaType(schema.annotationType);
    return "classification";
  }, [projectDetail.schemas]);

  const reviewableAnnotations = useMemo(
    () =>
      annotations.filter(
        (annotation) =>
          normalizeReviewStatus(annotation.reviewStatus || annotation.status) ===
          "submitted",
      ),
    [annotations],
  );

  const items = useMemo(
    () =>
      reviewableAnnotations.map((annotation) => {
        const parsed = parseAnnotationResult(
          annotation,
          labelById,
          labelByName,
          defaultAnnotationType,
        );

        return {
          id: String(annotation.id),
          annotationId: annotation.id,
          dataItemId: annotation.dataItemId ?? annotation.dataItem?.id,
          imageUrl: annotation.dataItemFileUrl || annotation.dataItem?.fileUrl || "",
          filename:
            annotation.dataItemFileName ||
            annotation.dataItem?.fileName ||
            `item-${annotation.dataItemId}`,
          annotationType: parsed.annotationType,
          selectedLabels: parsed.selectedLabels,
          boundingBoxes: parsed.boundingBoxes,
          annotatorName: annotation.annotatorName || annotation.annotator?.fullName || "N/A",
          datasetName:
            annotation.datasetName ||
            annotation.dataset?.name ||
            annotation.task?.datasetName ||
            annotation.task?.dataset?.name ||
            "N/A",
          createdAt: annotation.createdAt || null,
        };
      }),
    [defaultAnnotationType, labelById, labelByName, reviewableAnnotations],
  );

  useEffect(() => {
    if (items.length === 0) {
      setCurrentIndex(0);
      return;
    }
    if (currentIndex >= items.length) {
      setCurrentIndex(items.length - 1);
    }
  }, [currentIndex, items.length]);

  const currentItem = items[currentIndex] || null;
  useEffect(() => {
    setImgSize({ width: 0, height: 0 });
  }, [currentItem?.id]);

  const currentDecision = currentItem
    ? decisions[currentItem.id] || {
        decision: null,
        selectedReason: "",
        comment: "",
      }
    : { decision: null, selectedReason: "", comment: "" };

  const approvedCount = useMemo(
    () =>
      items.filter((item) => decisions[item.id]?.decision === "approve").length,
    [decisions, items],
  );
  const rejectedCount = useMemo(
    () =>
      items.filter((item) => decisions[item.id]?.decision === "reject").length,
    [decisions, items],
  );
  const allReviewed =
    items.length > 0 &&
    items.every((item) => {
      const decision = decisions[item.id]?.decision;
      return decision === "approve" || decision === "reject";
    });

  const datasetNames = useMemo(
    () =>
      Array.from(new Set(items.map((item) => item.datasetName).filter(Boolean))),
    [items],
  );

  const handleDecision = (nextDecision) => {
    if (!currentItem) return;
    setDecisions((previous) => ({
      ...previous,
      [currentItem.id]: {
        decision: nextDecision,
        selectedReason: nextDecision === "approve" ? "" : previous[currentItem.id]?.selectedReason || "",
        comment:
          nextDecision === "approve"
            ? ""
            : previous[currentItem.id]?.selectedReason &&
                previous[currentItem.id]?.selectedReason !== "Other"
              ? previous[currentItem.id].selectedReason
              : previous[currentItem.id]?.comment || "",
      },
    }));
  };

  const handleReasonSelect = (reason) => {
    if (!currentItem) return;
    setDecisions((previous) => ({
      ...previous,
      [currentItem.id]: {
        ...previous[currentItem.id],
        decision: "reject",
        selectedReason: reason,
        comment: reason === "Other" ? "" : reason || "",
      },
    }));
  };

  const handleCommentChange = (value) => {
    if (!currentItem) return;
    setDecisions((previous) => ({
      ...previous,
      [currentItem.id]: {
        ...previous[currentItem.id],
        decision: "reject",
        comment: value,
      },
    }));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (items.length === 0) return;

    const payloads = [];
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      const decisionState = decisions[item.id];
      const decision = decisionState?.decision;
      const comment = String(decisionState?.comment || "").trim();

      if (!decision) {
        setCurrentIndex(idx);
        toast.error("Please review all images before submitting.");
        return;
      }

      if (decision === "reject" && !comment) {
        setCurrentIndex(idx);
        toast.error("Please provide a rejection reason.");
        return;
      }

      payloads.push({
        annotationId: item.annotationId,
        status: decision === "reject" ? "NEED_FIX" : "APPROVED",
        comment: decision === "reject" ? comment : "",
      });
    }

    setSubmitting(true);
    setAnnotationError(null);
    try {
      for (const payload of payloads) {
        // Submit sequentially so first failing image can be shown immediately.
        // eslint-disable-next-line no-await-in-loop
        await submitReviewDecision(payload);
      }
      setSubmitted(true);
      setTimeout(() => navigate("/reviewer/queue"), 1000);
    } catch (error) {
      const message =
        error.response?.data?.message || error.message || "Failed to submit review";
      setAnnotationError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-100 text-center">
          <div className="text-5xl mb-4">OK</div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Review submitted successfully</h2>
          <p className="text-slate-400 text-xs mt-2">Redirecting to queue...</p>
        </div>
      </div>
    );
  }

  if (annotationLoading || (projectId && projectDetail.loading)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500 mx-auto" />
          <p className="text-slate-500 mt-3">Loading project annotations...</p>
        </div>
      </div>
    );
  }

  if (annotationError) {
    return (
      <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
        <p className="text-rose-500">{annotationError}</p>
      </div>
    );
  }

  if (!projectId && stateAnnotations.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-400">Invalid project.</p>
      </div>
    );
  }

  const projectName =
    projectDetail.project?.name ||
    location.state?.projectName ||
    annotations[0]?.projectName ||
    annotations[0]?.project?.name ||
    annotations[0]?.task?.projectName ||
    annotations[0]?.task?.project?.name ||
    (projectId ? `Project #${projectId}` : "Review Queue");

  if (!currentItem) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Review Project - {projectName}
            </h1>
            <p className="text-sm text-slate-500">No image is waiting for review in this project.</p>
          </div>
          <button
            onClick={() => navigate("/reviewer/queue")}
            className="text-sm text-slate-500 hover:text-slate-700 font-medium"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Review Project - {projectName}
          </h1>
          <p className="text-sm text-slate-500">
            Image {currentIndex + 1}/{items.length}: {currentItem.filename}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Dataset: {currentItem.datasetName} | Annotator: {currentItem.annotatorName}
          </p>
          {datasetNames.length > 1 && (
            <p className="text-xs text-slate-400 mt-1">
              Project datasets: {datasetNames.join(", ")}
            </p>
          )}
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
            selectedReason={currentDecision.selectedReason || ""}
            comment={currentDecision.comment || ""}
            rejectReasons={REJECT_REASONS}
            onDecision={handleDecision}
            onReasonSelect={handleReasonSelect}
            onCommentChange={handleCommentChange}
            readOnly={false}
          />

          <ReviewNavigation
            items={items}
            decisions={decisions}
            currentIndex={currentIndex}
            allReviewed={allReviewed}
            approvedCount={approvedCount}
            rejectedCount={rejectedCount}
            onNavigate={setCurrentIndex}
            onSubmit={handleSubmit}
            readOnly={false}
            submitting={submitting}
          />
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;
