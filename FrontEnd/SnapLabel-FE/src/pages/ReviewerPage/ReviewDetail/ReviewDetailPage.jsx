import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchReviewTaskAnnotationsRequest,
  fetchReviewDetailErrorTypesRequest,
  submitReviewDetailRequest,
  syncReviewTaskStartRequest,
  completeReviewDetailTaskRequest,
} from "../../../feature/reviewer/reviewerSlice";
import { fetchProjectDetailRequest } from "../../../feature/project/projectSlice";
import { toast } from "react-toastify";
import ReviewImagePanel from "./components/ReviewImagePanel/ReviewImagePanel";
import AnnotationInfoPanel from "./components/AnnotationInfoPanel";
import DecisionPanel from "./components/DecisionPanel";
import ReviewNavigation from "./components/ReviewNavigation";
import { parseCocoResultData } from "../../../helper/cocoAnnotationHelper";
import { formatDisplayDateTime } from "../../../util/format";

const mapSchemaType = (type) => {
  if ((type || "").toUpperCase() === "BOUNDING_BOX") return "bounding_box";
  if ((type || "").toUpperCase() === "POLYGON") return "polygon";
  return "classification";
};

const normalizeReviewStatus = (apiStatus) => {
  const status = String(apiStatus || "").trim().toUpperCase();
  if (status === "APPROVED" || status === "APPROVE") return "approved";
  if (status === "REJECTED" || status === "REJECT") return "rejected";
  if (
    status === "NOT_REVIEWED" ||
    status === "SUBMITTED" ||
    status === "PENDING_REVIEW"
  ) {
    return "not_reviewed";
  }
  return "unknown";
};

const normalizeTaskStatus = (apiStatus) => {
  const status = String(apiStatus || "").toUpperCase();
  if (status === "PENDING_REVIEW") return "pending";
  if (status === "IN_PROGRESS") return "in_progress";
  if (status === "WAITING_RELABEL_RESULT") return "waiting_relabel";
  if (status === "COMPLETED") return "completed";
  return "unknown";
};

const normalizeAnnotatorTaskStatus = (apiStatus) => {
  const status = String(apiStatus || "").toUpperCase();
  if (status === "SUBMITTED") return "submitted";
  if (status === "RELABEL_SUBMITTED") return "relabel_submitted";
  if (status === "REWORK_REQUIRED") return "rework_required";
  return "unknown";
};

const isReviewableStatus = (normalizedStatus) =>
  normalizedStatus === "not_reviewed" || normalizedStatus === "rejected";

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

const parseDateMillis = (value) => {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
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

  const labelId =
    value.labelId ?? value.category_id ?? value.categoryId ?? value.id;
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

const resolveLabelColor = (value, labelById, labelByName) => {
  if (!value || typeof value !== "object") return null;

  const labelId =
    value.labelId ?? value.category_id ?? value.categoryId ?? value.id;
  if (labelId !== undefined && labelId !== null) {
    const foundById = labelById.get(String(labelId));
    if (foundById?.color) return foundById.color;
  }

  const rawName = value.labelName || value.label || value.name;
  if (rawName) {
    const foundByName = labelByName.get(String(rawName).toLowerCase());
    if (foundByName?.color) return foundByName.color;
  }

  return null;
};

const parseAnnotationResult = (
  annotation,
  labelById,
  labelByName,
  defaultType = "classification",
) => {
  const resultData = annotation?.resultData || {};
  const externalLabelById = new Map();
  labelById.forEach((label, key) => {
    externalLabelById.set(String(key), {
      id: label?.id ?? key,
      name: label?.labelName || label?.name || `Label #${key}`,
      color: label?.color || null,
    });
  });
  const parsedCoco = parseCocoResultData(resultData, { externalLabelById });
  if (parsedCoco) {
    if (parsedCoco.annotationType === "polygon") {
      return {
        annotationType: "polygon",
        selectedLabels: [],
        boundingBoxes: [],
        polygons: (parsedCoco.polygons || []).map((polygon, idx) => ({
          id: polygon.id ?? `${annotation.id || "ann"}-polygon-${idx}`,
          label: polygon.label || polygon.name || `Polygon ${idx + 1}`,
          points: polygon.points || [],
          color: polygon.color || "#10b981",
        })),
      };
    }

    if (parsedCoco.annotationType === "bounding_box") {
      return {
        annotationType: "bounding_box",
        selectedLabels: [],
        boundingBoxes: (parsedCoco.boundingBoxes || []).map((box, idx) => ({
          id: box.id ?? `${annotation.id || "ann"}-${idx}`,
          label: box.label || box.name || `Box ${idx + 1}`,
          x: toNumber(box.x),
          y: toNumber(box.y),
          width: toNumber(box.width),
          height: toNumber(box.height),
          color: box.color || "#3b82f6",
        })),
        polygons: [],
      };
    }

    if (parsedCoco.annotationType === "classification") {
      return {
        annotationType: "classification",
        selectedLabels: (parsedCoco.selectedCategories || [])
          .map((category) => {
            if (!category) return null;
            const foundById = labelById.get(String(category.id));
            if (foundById?.labelName) return foundById.labelName;
            if (category.name) return category.name;
            return null;
          })
          .filter(Boolean),
        boundingBoxes: [],
        polygons: [],
      };
    }
  }

  const rawType = (resultData.type || "").toLowerCase();
  const normalizePoint = (point) => {
    if (!point) return null;
    if (Array.isArray(point) && point.length >= 2) {
      return { x: toNumber(point[0]), y: toNumber(point[1]) };
    }
    if (typeof point === "object") {
      return { x: toNumber(point.x), y: toNumber(point.y) };
    }
    return null;
  };

  const isBoundingBox =
    rawType === "bounding_box" ||
    Array.isArray(resultData.boxes) ||
    (resultData.x !== undefined &&
      resultData.y !== undefined &&
      resultData.width !== undefined &&
      resultData.height !== undefined);

  const isPolygon =
    rawType === "polygon" ||
    Array.isArray(resultData.polygons) ||
    Array.isArray(resultData.points);

  if (isPolygon) {
    const polygonsSource = Array.isArray(resultData.polygons)
      ? resultData.polygons
      : [resultData];
    const polygons = polygonsSource
      .map((polygon, idx) => {
        const normalizedPoints = (polygon?.points || [])
          .map(normalizePoint)
          .filter(Boolean);
        if (normalizedPoints.length < 3) return null;

        return {
          id: `${annotation.id || "ann"}-polygon-${idx}`,
          label:
            resolveLabelName(polygon, labelById, labelByName) ||
            `Polygon ${idx + 1}`,
          points: normalizedPoints,
          color:
            polygon?.color ||
            resolveLabelColor(polygon, labelById, labelByName) ||
            "#10b981",
        };
      })
      .filter(Boolean);

    return {
      annotationType: "polygon",
      selectedLabels: [],
      boundingBoxes: [],
      polygons,
    };
  }

  if (isBoundingBox) {
    const boxesSource = Array.isArray(resultData.boxes) ? resultData.boxes : [resultData];

    const boundingBoxes = boxesSource.map((box, idx) => ({
      id: `${annotation.id || "ann"}-${idx}`,
      label: resolveLabelName(box, labelById, labelByName) || `Box ${idx + 1}`,
      x: toNumber(box?.x),
      y: toNumber(box?.y),
      width: toNumber(box?.width),
      height: toNumber(box?.height),
      color: box?.color || resolveLabelColor(box, labelById, labelByName) || "#3b82f6",
    }));

    return {
      annotationType: "bounding_box",
      selectedLabels: [],
      boundingBoxes,
      polygons: [],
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
    polygons: [],
  };
};

function ReviewDetailPage() {
  const { reviewTaskId: routeReviewTaskId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const { projectDetail } = useSelector((state) => state.project);

  const [annotations, setAnnotations] = useState([]);
  const [annotationLoading, setAnnotationLoading] = useState(false);
  const [annotationError, setAnnotationError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [reviewTaskStatus, setReviewTaskStatus] = useState("unknown");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [decisions, setDecisions] = useState({});
  const [errorTypes, setErrorTypes] = useState([]);
  const [errorTypeLoading, setErrorTypeLoading] = useState(false);
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const hasRequestedInProgressSync = useRef(false);

  const runReviewerSagaAction = (actionCreator, payload = {}) =>
    new Promise((resolve, reject) => {
      dispatch(
        actionCreator({
          ...payload,
          onSuccess: resolve,
          onError: reject,
        }),
      );
    });

  const projectIdFromState = Number(location.state?.projectId);
  const baseProjectId = Number.isFinite(projectIdFromState)
    ? projectIdFromState
    : null;
  const projectId = Number.isFinite(baseProjectId)
    ? baseProjectId
    : extractProjectId(annotations[0]);

  const parsedReviewTaskId = Number(routeReviewTaskId);
  const reviewTaskId =
    Number.isFinite(parsedReviewTaskId) && parsedReviewTaskId > 0
      ? parsedReviewTaskId
      : null;
  const isReadOnly = Boolean(location.state?.readOnly);
  const shouldMarkInProgress =
    !isReadOnly &&
    Boolean(location.state?.shouldMarkInProgress) &&
    Boolean(reviewTaskId);
  const taskStatusFromState = normalizeTaskStatus(
    location.state?.taskRawStatus || location.state?.taskStatus,
  );
  const annotatorTaskStatusFromState = normalizeAnnotatorTaskStatus(
    location.state?.annotatorTaskStatus,
  );
  const reviewStartDateValue =
    location.state?.startDate ||
    location.state?.assignedDate ||
    null;
  const reviewDueDateValue =
    location.state?.dueDate ||
    null;
  const timelineInfo = useMemo(() => {
    const startMs = parseDateMillis(reviewStartDateValue);
    const dueMs = parseDateMillis(reviewDueDateValue);
    if (!startMs || !dueMs || dueMs <= startMs) {
      return null;
    }

    const totalMs = dueMs - startMs;
    const cutoffMs = startMs + totalMs * 0.9;
    const nowMs = Date.now();
    const elapsedRatio = Math.min(1, Math.max(0, (nowMs - startMs) / totalMs));

    return {
      startMs,
      dueMs,
      cutoffMs,
      progressPercent: Math.round(elapsedRatio * 100),
      inFinalTenPercent: nowMs >= cutoffMs,
    };
  }, [reviewDueDateValue, reviewStartDateValue]);
  const canRequestRelabelByTimeline = !timelineInfo?.inFinalTenPercent;

  useEffect(() => {
    setSubmitted(false);
    setSubmitting(false);
    setCompleting(false);
    setReviewTaskStatus(taskStatusFromState);
    hasRequestedInProgressSync.current = false;
  }, [isReadOnly, reviewTaskId, taskStatusFromState]);

  useEffect(() => {
    if (!shouldMarkInProgress || !reviewTaskId) return;
    if (hasRequestedInProgressSync.current) return;

    hasRequestedInProgressSync.current = true;

    const syncTaskStatus = async () => {
      try {
        const result = await runReviewerSagaAction(syncReviewTaskStartRequest, {
          reviewTaskId,
        });
        const normalizedSyncedStatus = normalizeTaskStatus(result?.status);
        setReviewTaskStatus(
          normalizedSyncedStatus === "unknown" ? "in_progress" : normalizedSyncedStatus,
        );
      } catch (error) {
        toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Failed to start review task",
        );
      }
    };

    syncTaskStatus();
  }, [reviewTaskId, shouldMarkInProgress]);

  useEffect(() => {
    if (isReadOnly) {
      setErrorTypes([]);
      setErrorTypeLoading(false);
      return undefined;
    }

    let isMounted = true;

    const loadErrorTypes = async () => {
      setErrorTypeLoading(true);
      try {
        const data = await runReviewerSagaAction(
          fetchReviewDetailErrorTypesRequest,
        );
        if (!isMounted) return;

        const normalized = (Array.isArray(data) ? data : [])
          .map((item) => {
            const id = Number(item?.id);
            const name = String(item?.name || "").trim();
            if (!Number.isFinite(id) || id <= 0 || !name) return null;
            return {
              id,
              name,
              severity: item?.severity || "",
            };
          })
          .filter(Boolean);

        setErrorTypes(normalized);
      } catch (error) {
        if (!isMounted) return;
        setErrorTypes([]);
        toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Failed to load rejection reasons",
        );
      } finally {
        if (isMounted) setErrorTypeLoading(false);
      }
    };

    loadErrorTypes();

    return () => {
      isMounted = false;
    };
  }, [isReadOnly]);

  useEffect(() => {
    const numericProjectId = Number(projectId);
    if (!Number.isFinite(numericProjectId) || numericProjectId <= 0) return;

    const loadedProjectId = Number(projectDetail?.project?.id);
    if (Number.isFinite(loadedProjectId) && loadedProjectId === numericProjectId) {
      return;
    }

    dispatch(
      fetchProjectDetailRequest({
        projectId: numericProjectId,
        minimal: true,
      }),
    );
  }, [dispatch, projectDetail?.project?.id, projectId]);

  // Always refetch annotations whenever detail route param changes.
  useEffect(() => {
    let isMounted = true;
    const deriveDecisionFromAnnotation = (annotation) => {
      const status = normalizeReviewStatus(annotation.reviewStatus || annotation.status);
      if (status === "approved") {
        return { decision: "approve", selectedReason: "" };
      }
      if (status === "rejected") {
        return { decision: "reject", selectedReason: "" };
      }
      return { decision: null, selectedReason: "" };
    };

    const initializeDecisions = (sourceAnnotations) => {
      setDecisions((previous) => {
        const next = {};
        sourceAnnotations
          .filter((annotation) => {
            if (isReadOnly) return true;
            return isReviewableStatus(
              normalizeReviewStatus(annotation.reviewStatus || annotation.status),
            );
          })
          .forEach((annotation) => {
            const key = String(annotation.id);
            next[key] = isReadOnly
              ? deriveDecisionFromAnnotation(annotation)
              : previous[key] || {
                  decision: null,
                  selectedReason: "",
                };
          });
        return next;
      });
    };

    const loadReviewTaskAnnotations = async () => {
      if (!reviewTaskId) {
        setAnnotationError("Missing review task ID.");
        setAnnotationLoading(false);
        return;
      }

      setAnnotationLoading(true);
      setAnnotationError(null);

      try {
        const data = await runReviewerSagaAction(
          fetchReviewTaskAnnotationsRequest,
          { reviewTaskId },
        );
        const sorted = [...(data || [])].sort(
          (a, b) =>
            new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
        );

        if (!isMounted) return;
        setAnnotations(sorted);
        initializeDecisions(sorted);
      } catch (error) {
        if (!isMounted) return;
        setAnnotationError(
          error.response?.data?.message ||
            error.message ||
            "Failed to load review task annotations",
        );
      } finally {
        if (isMounted) setAnnotationLoading(false);
      }
    };

    loadReviewTaskAnnotations();

    return () => {
      isMounted = false;
    };
  }, [isReadOnly, reviewTaskId]);

  const hasMatchingProjectDetail = useMemo(() => {
    const detailProjectId = Number(projectDetail?.project?.id);
    if (!Number.isFinite(detailProjectId) || !Number.isFinite(projectId)) {
      return false;
    }
    return detailProjectId === Number(projectId);
  }, [projectDetail?.project?.id, projectId]);

  const effectiveLabelsMap = hasMatchingProjectDetail
    ? projectDetail?.labelsMap || {}
    : {};
  const effectiveSchemas = hasMatchingProjectDetail
    ? projectDetail?.schemas || []
    : [];

  const { byId: labelById, byName: labelByName } = useMemo(
    () => buildLabelLookup(effectiveLabelsMap),
    [effectiveLabelsMap],
  );

  const defaultAnnotationType = useMemo(() => {
    const schema = (effectiveSchemas || [])[0];
    if (schema) return mapSchemaType(schema.annotationType);
    return "classification";
  }, [effectiveSchemas]);

  const reviewableAnnotations = useMemo(
    () =>
      annotations.filter((annotation) => {
        if (isReadOnly) return true;
        return isReviewableStatus(
          normalizeReviewStatus(annotation.reviewStatus || annotation.status),
        );
      }),
    [annotations, isReadOnly],
  );

  const allAnnotationsReviewedByStatus = useMemo(() => {
    if (isReadOnly) return false;
    if (!annotations.length) return false;
    return annotations.every((annotation) => {
      const status = normalizeReviewStatus(annotation.reviewStatus || annotation.status);
      return status === "approved" || status === "rejected";
    });
  }, [annotations, isReadOnly]);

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
          reviewId: Number.isFinite(Number(annotation.reviewId))
            ? Number(annotation.reviewId)
            : null,
          reviewStatus: normalizeReviewStatus(
            annotation.reviewStatus || annotation.status,
          ),
          dataItemId: annotation.dataItemId ?? annotation.dataItem?.id,
          imageUrl: annotation.dataItemFileUrl || annotation.dataItem?.fileUrl || "",
          filename:
            annotation.dataItemFileName ||
            annotation.dataItem?.fileName ||
            `item-${annotation.dataItemId}`,
          annotationType: parsed.annotationType,
          selectedLabels: parsed.selectedLabels,
          boundingBoxes: parsed.boundingBoxes,
          polygons: parsed.polygons,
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

  const rejectReasonOptions = useMemo(() => {
    return errorTypes.map((errorType) => ({
      value: String(errorType.id),
      label: errorType.name,
      id: errorType.id,
      severity: errorType.severity,
    }));
  }, [errorTypes]);

  const rejectReasonByValue = useMemo(() => {
    const lookup = new Map();
    rejectReasonOptions.forEach((option) => {
      lookup.set(option.value, option);
    });
    return lookup;
  }, [rejectReasonOptions]);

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
      }
    : { decision: null, selectedReason: "" };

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
      if (item.reviewStatus === "approved") return true;
      const decision = decisions[item.id]?.decision;
      return decision === "approve" || decision === "reject";
    });

  const datasetNames = useMemo(
    () =>
      Array.from(new Set(items.map((item) => item.datasetName).filter(Boolean))),
    [items],
  );

  const handleDecision = (nextDecision) => {
    if (isReadOnly || submitted) return;
    if (!currentItem) return;
    if (currentItem.reviewStatus === "approved") return;
    setDecisions((previous) => {
      const previousDecision = previous[currentItem.id] || {};
      return {
        ...previous,
        [currentItem.id]: {
          decision: nextDecision,
          selectedReason:
            nextDecision === "approve" ? "" : previousDecision.selectedReason || "",
        },
      };
    });
  };

  const handleReasonSelect = (reasonValue) => {
    if (isReadOnly || submitted) return;
    if (!currentItem) return;
    if (currentItem.reviewStatus === "approved") return;
    setDecisions((previous) => ({
      ...previous,
      [currentItem.id]: {
        ...previous[currentItem.id],
        decision: "reject",
        selectedReason: reasonValue,
      },
    }));
  };

  const handleSubmit = async () => {
    if (isReadOnly) return;
    if (submitted) return;
    if (submitting) return;
    if (items.length === 0) return;
    if (!reviewTaskId) {
      toast.error("Missing review task ID.");
      return;
    }

    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      if (item.reviewStatus === "approved") {
        continue;
      }
      const decisionState = decisions[item.id];
      const decision = decisionState?.decision;
      const selectedReason = String(decisionState?.selectedReason || "").trim();

      if (!decision) {
        setCurrentIndex(idx);
        toast.error("Please review all images before submitting.");
        return;
      }

      if (decision === "reject" && !selectedReason) {
        setCurrentIndex(idx);
        toast.error("Please select a rejection reason.");
        return;
      }

      if (item.reviewStatus === "rejected" && !Number.isFinite(Number(item.reviewId))) {
        setCurrentIndex(idx);
        toast.error("Missing review ID for rejected annotation.");
        return;
      }
    }

    setSubmitting(true);
    setAnnotationError(null);
    const submissions = items
      .filter((item) => item.reviewStatus !== "approved")
      .map((item) => {
      const decisionState = decisions[item.id];
      const decision = decisionState?.decision;
      const isUpdateReview = item.reviewStatus === "rejected";

      const basePayload = {
        annotationId: item.annotationId,
        status: decision === "approve" ? "APPROVED" : "REJECTED",
        comment: "",
        errorTypeIds: [],
        reviewTaskId,
      };
      if (decision === "approve") {
        return isUpdateReview
          ? {
              mode: "update",
              reviewId: item.reviewId,
              payload: basePayload,
            }
          : {
              mode: "create",
              payload: basePayload,
            };
      }

      const selectedReason = String(decisionState?.selectedReason || "").trim();
      const existingErrorTypeId = Number(selectedReason);
      const comment = String(
        rejectReasonByValue.get(selectedReason)?.label || "",
      ).trim();
      const rejectPayload = {
        ...basePayload,
        status: "REJECTED",
        comment,
        errorTypeIds: Number.isFinite(existingErrorTypeId) && existingErrorTypeId > 0
          ? [existingErrorTypeId]
          : [],
      };

      return isUpdateReview
        ? {
            mode: "update",
            reviewId: item.reviewId,
            payload: rejectPayload,
          }
        : {
            mode: "create",
            payload: rejectPayload,
          };
      });

    try {
      const submitResult = await runReviewerSagaAction(submitReviewDetailRequest, {
        reviewTaskId,
        submissions,
        allowRequestRelabel: canRequestRelabelByTimeline,
      });

      setSubmitted(true);
      if (submitResult?.requestedRelabel) {
        toast.success("Relabel requested successfully.");
        navigate("/reviewer/queue", { replace: true });
        return;
      }

      setReviewTaskStatus("in_progress");
      if (submitResult?.hasRejectedSubmission) {
        toast.info("Task is in final 10% of timeline, so relabel request is skipped.");
      } else {
        toast.success("Review submitted. Click Complete to finish the task.");
      }
    } catch (submitError) {
      const failedIndex = Number(submitError?.failedIndex);
      if (Number.isFinite(failedIndex) && failedIndex >= 0) {
        setCurrentIndex(failedIndex);
      }
      const message =
        submitError?.message ||
        submitError?.error?.response?.data?.message ||
        submitError?.error?.message ||
        "Failed to submit review";
      setAnnotationError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (annotationLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500 mx-auto" />
          <p className="text-slate-500 mt-3">Loading review task annotations...</p>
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

  if (!reviewTaskId) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-400">Missing review task.</p>
      </div>
    );
  }

  const projectName = 
    (hasMatchingProjectDetail ? projectDetail?.project?.name : null) ||
    location.state?.projectName ||
    annotations[0]?.projectName ||
    annotations[0]?.project?.name ||
    annotations[0]?.task?.projectName ||
    annotations[0]?.task?.project?.name ||
    (projectId ? `Project #${projectId}` : "Review Queue");
  const backTarget = location.state?.backTo || "/reviewer/queue";
  const isRereviewMode =
    backTarget === "/reviewer/re-review" ||
    taskStatusFromState === "waiting_relabel" ||
    annotatorTaskStatusFromState === "relabel_submitted" ||
    annotatorTaskStatusFromState === "rework_required";
  const isTaskInProgress = reviewTaskStatus === "in_progress";
  const hasSubmittedReview =
    submitted ||
    (!isRereviewMode && isTaskInProgress && allAnnotationsReviewedByStatus);
  const canShowComplete = !isReadOnly && isTaskInProgress && hasSubmittedReview;
  const isDecisionReadOnly = isReadOnly || hasSubmittedReview;
  const shouldShowTimeline = !isReadOnly && Boolean(timelineInfo);
  const timelineProgressPercent = timelineInfo?.progressPercent ?? 0;
  const greenElapsedPercent = Math.min(90, Math.max(0, timelineProgressPercent));
  const redElapsedPercent = Math.max(0, timelineProgressPercent - 90);

  const handleComplete = async () => {
    if (isReadOnly) return;
    if (!canShowComplete) return;
    if (!reviewTaskId) {
      toast.error("Missing review task ID.");
      return;
    }
    if (completing) return;

    setCompleting(true);
    setAnnotationError(null);
    try {
      await runReviewerSagaAction(completeReviewDetailTaskRequest, {
        reviewTaskId,
      });
      setReviewTaskStatus("completed");
      toast.success("Review task completed successfully.");
      navigate("/reviewer/queue", { replace: true });
    } catch (completeError) {
      const message =
        completeError?.message ||
        completeError?.error?.response?.data?.message ||
        completeError?.error?.message ||
        "Failed to complete review task";
      setAnnotationError(message);
      toast.error(message);
    } finally {
      setCompleting(false);
    }
  };

  if (!currentItem) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Review Project - {projectName}
            </h1>
            <p className="text-sm text-slate-500">No image is waiting for review in this project.</p>
            {canShowComplete && (
              <p className="text-xs text-emerald-700 mt-1 font-medium">
                Review submitted. Click Complete to update task status.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canShowComplete && (
              <button
                onClick={handleComplete}
                disabled={completing}
                className={`text-sm font-semibold px-4 py-2 rounded-lg transition-colors ${
                  completing
                    ? "bg-emerald-100 text-emerald-500 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white"
                }`}
              >
                {completing ? "Completing..." : "Complete"}
              </button>
            )}
            <button
              onClick={() => navigate(backTarget)}
              className="text-sm text-slate-500 hover:text-slate-700 font-medium"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden pb-1">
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
          {isReadOnly && (
            <p className="text-xs text-amber-700 mt-1 font-medium">
              View-only mode from history
            </p>
          )}
          {!isReadOnly && canShowComplete && (
            <p className="text-xs text-emerald-700 mt-1 font-medium">
              Review submitted. Click Complete to update task status.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canShowComplete && (
            <button
              onClick={handleComplete}
              disabled={completing}
              className={`text-sm font-semibold px-4 py-2 rounded-lg transition-colors ${
                completing
                  ? "bg-emerald-100 text-emerald-500 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              {completing ? "Completing..." : "Complete"}
            </button>
          )}
          <button
            onClick={() => navigate(backTarget)}
            className="text-sm text-slate-500 hover:text-slate-700 font-medium"
          >
            Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0 lg:[grid-template-rows:minmax(0,1fr)]">
        <ReviewImagePanel
          item={currentItem}
          imgSize={imgSize}
          onImgLoad={setImgSize}
        />

        <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">
          <AnnotationInfoPanel item={currentItem} />

          {shouldShowTimeline && (
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-semibold text-slate-700">
                  Review timeline
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    canRequestRelabelByTimeline
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {canRequestRelabelByTimeline ? "Relabel allowed" : "No relabel"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>Start: {formatDisplayDateTime(reviewStartDateValue)}</span>
                <span>Due: {formatDisplayDateTime(reviewDueDateValue)}</span>
              </div>
              <div className="relative mt-2 mb-8">
                <div
                  className="h-2.5 rounded-full overflow-hidden border border-slate-200"
                  style={{
                    background:
                      "linear-gradient(to right, #86efac 0%, #86efac 90%, #fda4af 90%, #fda4af 100%)",
                  }}
                />
                <div
                  className="absolute top-0 left-0 h-2.5 rounded-l-full bg-emerald-500/60 pointer-events-none"
                  style={{
                    width: `${greenElapsedPercent}%`,
                  }}
                />
                {redElapsedPercent > 0 && (
                  <div
                    className="absolute top-0 h-2.5 bg-rose-500/65 pointer-events-none"
                    style={{
                      left: "90%",
                      width: `${redElapsedPercent}%`,
                    }}
                  />
                )}
                <div
                  className="absolute inset-y-0 w-[1px] bg-slate-500/80"
                  style={{
                    left: "90%",
                    transform: "translateX(-0.5px)",
                  }}
                />
                <div
                  className="absolute -top-1 h-4 w-[2px] bg-emerald-600 shadow-[0_0_8px_rgba(5,150,105,0.8)]"
                  style={{
                    left: `${timelineInfo.progressPercent}%`,
                    transform: "translateX(-1px)",
                  }}
                >
                  <span className="absolute top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Now
                  </span>
                </div>
                <span className="absolute top-4 left-[90%] -translate-x-1/2 whitespace-nowrap rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                  No relabel
                </span>
              </div>
            </div>
          )}

          <DecisionPanel
            currentDecision={currentDecision}
            selectedReason={currentDecision.selectedReason || ""}
            rejectReasons={rejectReasonOptions}
            loadingReasons={errorTypeLoading}
            onDecision={handleDecision}
            onReasonSelect={handleReasonSelect}
            readOnly={isDecisionReadOnly || currentItem?.reviewStatus === "approved"}
          />

          <div>
            <ReviewNavigation
              items={items}
              decisions={decisions}
              currentIndex={currentIndex}
              allReviewed={allReviewed}
              approvedCount={approvedCount}
              rejectedCount={rejectedCount}
              onNavigate={setCurrentIndex}
              onSubmit={handleSubmit}
              readOnly={isDecisionReadOnly}
              submitted={submitted}
              submitting={submitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;
