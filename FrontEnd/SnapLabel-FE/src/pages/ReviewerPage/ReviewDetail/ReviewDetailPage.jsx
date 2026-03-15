import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProjectDetailRequest } from "../../../feature/project/projectSlice";
import {
  completeReviewTask,
  fetchErrorTypes,
  fetchReviewTaskById,
  fetchReviewTaskAnnotations,
  startReviewTask,
  submitReviewDecision,
} from "../../../feature/reviewer/reviewerAPI";
import { toast } from "react-toastify";
import ReviewImagePanel from "./components/ReviewImagePanel/ReviewImagePanel";
import AnnotationInfoPanel from "./components/AnnotationInfoPanel";
import DecisionPanel from "./components/DecisionPanel";
import ReviewNavigation from "./components/ReviewNavigation";
import { parseCocoResultData } from "../../../helper/cocoAnnotationHelper";

const mapSchemaType = (type) => {
  if ((type || "").toUpperCase() === "BOUNDING_BOX") return "bounding_box";
  if ((type || "").toUpperCase() === "POLYGON") return "polygon";
  return "classification";
};

const normalizeReviewStatus = (apiStatus) => {
  const status = String(apiStatus || "").toUpperCase();
  if (status === "APPROVED") return "approved";
  if (status === "REJECTED") return "rejected";
  return "submitted";
};

const getStatusCode = (error) => error?.response?.status ?? null;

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

const extractTaskId = (annotation) => {
  const value =
    annotation?.taskId ??
    annotation?.annotatorTaskId ??
    annotation?.task?.id ??
    annotation?.task?.annotatorTaskId ??
    null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const extractReviewTaskId = (annotation) => {
  const value =
    annotation?.reviewTaskId ??
    annotation?.task?.reviewTaskId ??
    annotation?.reviewTask?.id ??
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
    if (foundById?.colorCode) return foundById.colorCode;
  }

  const rawName = value.labelName || value.label || value.name;
  if (rawName) {
    const foundByName = labelByName.get(String(rawName).toLowerCase());
    if (foundByName?.colorCode) return foundByName.colorCode;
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
      color: label?.colorCode || label?.color || null,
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
  const { projectId: routeProjectId, reviewTaskId: routeReviewTaskId } = useParams();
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
  const [errorTypes, setErrorTypes] = useState([]);
  const [errorTypeLoading, setErrorTypeLoading] = useState(false);
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const hasRequestedInProgressSync = useRef(false);

  const stateAnnotations = useMemo(
    () => (Array.isArray(location.state?.annotations) ? location.state.annotations : []),
    [location.state],
  );

  const projectIdFromRoute = Number(routeProjectId);
  const projectIdFromState = Number(location.state?.projectId);
  const projectIdFromStateAnnotations = extractProjectId(stateAnnotations[0]);
  const baseProjectId = Number.isFinite(projectIdFromRoute)
    ? projectIdFromRoute
    : Number.isFinite(projectIdFromState)
      ? projectIdFromState
      : projectIdFromStateAnnotations;
  const projectId = Number.isFinite(baseProjectId)
    ? baseProjectId
    : extractProjectId(annotations[0]);

  const annotatorTaskIdFromState = Number(location.state?.annotatorTaskId);
  const annotatorTaskIdFromStateAnnotations = extractTaskId(stateAnnotations[0]);
  const annotatorTaskId = Number.isFinite(annotatorTaskIdFromState)
    ? annotatorTaskIdFromState
    : annotatorTaskIdFromStateAnnotations;

  const reviewTaskIdFromRoute = Number(routeReviewTaskId);
  const reviewTaskIdFromState = Number(location.state?.reviewTaskId);
  const reviewTaskIdFromStateAnnotations = extractReviewTaskId(stateAnnotations[0]);
  const reviewTaskId = Number.isFinite(reviewTaskIdFromRoute)
    ? reviewTaskIdFromRoute
    : Number.isFinite(reviewTaskIdFromState)
      ? reviewTaskIdFromState
      : reviewTaskIdFromStateAnnotations;
  const isReadOnly = Boolean(location.state?.readOnly);
  const shouldMarkInProgress =
    !isReadOnly &&
    Boolean(location.state?.shouldMarkInProgress) &&
    Boolean(reviewTaskId);

  useEffect(() => {
    if (!shouldMarkInProgress || !reviewTaskId) return;
    if (hasRequestedInProgressSync.current) return;

    hasRequestedInProgressSync.current = true;

    const syncTaskStatus = async () => {
      try {
        const task = await fetchReviewTaskById(reviewTaskId);
        const currentStatus = String(task?.status || "").toUpperCase();

        // Start only when task is still ASSIGNED.
        if (currentStatus && currentStatus !== "ASSIGNED") return;

        await startReviewTask(reviewTaskId);
      } catch (error) {
        const statusCode = getStatusCode(error);
        const message = String(
          error?.response?.data?.message || error?.message || "",
        ).toLowerCase();
        // Ignore stale status race (already started by another session/click).
        if (
          statusCode === 400 ||
          statusCode === 409 ||
          message.includes("assigned status")
        ) {
          return;
        }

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
        const data = await fetchErrorTypes();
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
            return (
              normalizeReviewStatus(annotation.reviewStatus || annotation.status) ===
              "submitted"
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

    const loadAnnotationsByProject = async () => {
      setAnnotationLoading(true);
      setAnnotationError(null);

      if (reviewTaskId) {
        try {
          const data = await fetchReviewTaskAnnotations(reviewTaskId);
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
        return;
      }

      if (stateAnnotations.length > 0) {
        const scopedByTask = annotatorTaskId
          ? stateAnnotations.filter(
              (annotation) => extractTaskId(annotation) === Number(annotatorTaskId),
            )
          : stateAnnotations;
        const sorted = [...scopedByTask].sort(
          (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
        );
        if (!isMounted) return;
        setAnnotations(sorted);
        initializeDecisions(sorted);
        setAnnotationLoading(false);
        return;
      }

      setAnnotationError("Missing review task ID.");
      setAnnotationLoading(false);
    };

    loadAnnotationsByProject();

    return () => {
      isMounted = false;
    };
  }, [annotatorTaskId, isReadOnly, reviewTaskId, stateAnnotations]);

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
      annotations.filter((annotation) => {
        if (isReadOnly) return true;
        return (
          normalizeReviewStatus(annotation.reviewStatus || annotation.status) ===
          "submitted"
        );
      }),
    [annotations, isReadOnly],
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
    if (!currentItem) return;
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
    if (submitting) return;
    if (items.length === 0) return;
    if (!reviewTaskId) {
      toast.error("Missing review task ID.");
      return;
    }

    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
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
    }

    setSubmitting(true);
    setAnnotationError(null);
    let failedIndex = -1;
    try {
      for (let idx = 0; idx < items.length; idx += 1) {
        failedIndex = idx;
        const item = items[idx];
        const decisionState = decisions[item.id];
        const decision = decisionState?.decision;

        if (decision === "approve") {
          await submitReviewDecision({
            annotationId: item.annotationId,
            status: "APPROVED",
            comment: "",
            errorTypeIds: [],
            reviewTaskId,
          });
          continue;
        }

        const selectedReason = String(decisionState?.selectedReason || "").trim();
        const existingErrorTypeId = Number(selectedReason);
        if (!Number.isFinite(existingErrorTypeId) || existingErrorTypeId <= 0) {
          throw new Error("Invalid rejection reason selected.");
        }

        const comment = String(rejectReasonByValue.get(selectedReason)?.label || "").trim();
        const errorTypeIds = [existingErrorTypeId];

        // Submit sequentially so first failing image can be shown immediately.
        await submitReviewDecision({
          annotationId: item.annotationId,
          status: "REJECTED",
          comment,
          errorTypeIds,
          reviewTaskId,
        });
      }

      await completeReviewTask(reviewTaskId);

      setSubmitted(true);
      setTimeout(() => navigate("/reviewer/queue"), 1000);
    } catch (error) {
      if (failedIndex >= 0) {
        setCurrentIndex(failedIndex);
      }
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

  if (!reviewTaskId && stateAnnotations.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-400">Missing review task.</p>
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
  const backTarget = location.state?.backTo || "/reviewer/queue";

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
            onClick={() => navigate(backTarget)}
            className="text-sm text-slate-500 hover:text-slate-700 font-medium"
          >
            Back
          </button>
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
        </div>

        <button
          onClick={() => navigate(backTarget)}
          className="text-sm text-slate-500 hover:text-slate-700 font-medium"
        >
          Back
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0 lg:[grid-template-rows:minmax(0,1fr)]">
        <ReviewImagePanel
          item={currentItem}
          imgSize={imgSize}
          onImgLoad={setImgSize}
        />

        <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">
          <AnnotationInfoPanel item={currentItem} />

          <DecisionPanel
            currentDecision={currentDecision}
            selectedReason={currentDecision.selectedReason || ""}
            rejectReasons={rejectReasonOptions}
            loadingReasons={errorTypeLoading}
            onDecision={handleDecision}
            onReasonSelect={handleReasonSelect}
            readOnly={isReadOnly}
          />

          <div className="lg:mt-auto">
            <ReviewNavigation
              items={items}
              decisions={decisions}
              currentIndex={currentIndex}
              allReviewed={allReviewed}
              approvedCount={approvedCount}
              rejectedCount={rejectedCount}
              onNavigate={setCurrentIndex}
              onSubmit={handleSubmit}
              readOnly={isReadOnly}
              submitting={submitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;

