import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { parseCocoResultData } from "../../../../helper/cocoAnnotationHelper";
import { baseURL } from "../../../../constant/common";
import BBoxOverlay from "../../../ReviewerPage/ReviewDetail/components/ReviewImagePanel/components/BBoxOverlay";
import {
  fetchProjectArchivedAcceptedConsensusRequest,
  fetchProjectFinalizationOverviewRequest,
  submitProjectFinalizationRequest,
} from "../../../../feature/project/projectSlice";

const PAGE_SIZE = 20;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toDataItemKey = (dataItemId) => {
  const normalizedDataItemId = toNumber(dataItemId);
  if (normalizedDataItemId === null) {
    return "";
  }
  return String(normalizedDataItemId);
};

const normalizeFileIdentity = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const noHash = raw.split("#")[0];
  const noQuery = noHash.split("?")[0];
  const lower = noQuery.toLowerCase();

  if (/^https?:\/\//i.test(lower)) {
    try {
      const parsed = new URL(lower);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return lower;
    }
  }

  return lower;
};

const resolveFileGroupKey = (row) => {
  const normalizedUrl = normalizeFileIdentity(row?.dataItemFileUrl);
  if (normalizedUrl) return `url::${normalizedUrl}`;

  const normalizedName = normalizeFileIdentity(row?.dataItemFileName);
  if (normalizedName) return `name::${normalizedName}`;

  const dataItemKey = toDataItemKey(row?.dataItemId);
  if (dataItemKey) return `item::${dataItemKey}`;
  return "";
};

const resolveFileDisplayName = (row) => {
  const fileName = String(row?.dataItemFileName || "").trim();
  if (fileName) return fileName;
  const fileUrl = String(row?.dataItemFileUrl || "").trim();
  if (fileUrl) return fileUrl;
  const dataItemId = toNumber(row?.dataItemId);
  return dataItemId === null ? "Unknown file" : `Data item #${dataItemId}`;
};

const toLabelText = (value) => {
  if (value === null || value === undefined) return "";
  const normalized = String(value).trim();
  return normalized;
};

const resolveLabelName = (entry) => {
  if (entry === null || entry === undefined) return "";
  if (typeof entry === "string" || typeof entry === "number") {
    return toLabelText(entry);
  }
  if (typeof entry !== "object") return "";

  const directName = toLabelText(
    entry?.labelName ||
      entry?.label ||
      entry?.name ||
      entry?.categoryName ||
      entry?.attributes?.name,
  );
  if (directName) return directName;

  const labelId =
    entry?.labelId ?? entry?.categoryId ?? entry?.category_id ?? entry?.id;
  if (labelId === null || labelId === undefined) return "";
  return `Label #${labelId}`;
};

const buildLabelStats = (labelNames = []) => {
  const byKey = new Map();

  labelNames.forEach((labelName) => {
    const normalized = toLabelText(labelName);
    if (!normalized) return;

    const key = normalized.toLowerCase();
    if (!byKey.has(key)) {
      byKey.set(key, { name: normalized, count: 1 });
      return;
    }

    const existing = byKey.get(key);
    byKey.set(key, { ...existing, count: existing.count + 1 });
  });

  return Array.from(byKey.values()).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
};

const normalizePoint = (point) => {
  if (!point) return null;
  if (Array.isArray(point) && point.length >= 2) {
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }
  if (typeof point === "object") {
    const x = Number(point?.x);
    const y = Number(point?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }
  return null;
};

const pointsFromSegmentation = (segmentation) => {
  if (!Array.isArray(segmentation) || segmentation.length === 0) return [];
  const flat = Array.isArray(segmentation[0]) ? segmentation[0] : segmentation;
  if (!Array.isArray(flat)) return [];

  const points = [];
  for (let index = 0; index < flat.length - 1; index += 2) {
    const point = normalizePoint([flat[index], flat[index + 1]]);
    if (point) points.push(point);
  }
  return points;
};

const extractOverlayFromResultData = (resultData) => {
  const empty = { boxes: [], polygons: [] };
  if (!resultData || typeof resultData !== "object") return empty;

  const parsedCoco = parseCocoResultData(resultData);
  if (parsedCoco?.annotationType === "bounding_box") {
    return {
      boxes: (parsedCoco.boundingBoxes || []).map((box, index) => ({
        id: box?.id ?? `bbox-${index + 1}`,
        label: box?.label || box?.name || `Box ${index + 1}`,
        color: box?.color || null,
        x: Number(box?.x || 0),
        y: Number(box?.y || 0),
        width: Number(box?.width || 0),
        height: Number(box?.height || 0),
      })),
      polygons: [],
    };
  }

  if (parsedCoco?.annotationType === "polygon") {
    return {
      boxes: [],
      polygons: (parsedCoco.polygons || []).map((polygon, index) => ({
        id: polygon?.id ?? `polygon-${index + 1}`,
        label: polygon?.label || polygon?.name || `Polygon ${index + 1}`,
        color: polygon?.color || null,
        points: (polygon?.points || []).map(normalizePoint).filter(Boolean),
      })),
    };
  }

  const directBoxes = Array.isArray(resultData?.boxes)
    ? resultData.boxes
    : resultData?.x !== undefined &&
        resultData?.y !== undefined &&
        resultData?.width !== undefined &&
        resultData?.height !== undefined
      ? [resultData]
      : [];

  const directPolygons = Array.isArray(resultData?.polygons)
    ? resultData.polygons
    : Array.isArray(resultData?.points)
      ? [resultData]
      : [];

  const annotationPolygons = Array.isArray(resultData?.annotations)
    ? resultData.annotations
        .map((annotation, index) => {
          const pointsFromPairs = Array.isArray(annotation?.points)
            ? annotation.points.map(normalizePoint).filter(Boolean)
            : [];
          const pointsFromCocoSegmentation = pointsFromSegmentation(
            annotation?.segmentation,
          );
          const points =
            pointsFromPairs.length >= 3
              ? pointsFromPairs
              : pointsFromCocoSegmentation;

          if (points.length < 3) return null;
          return {
            id: annotation?.id ?? `annotation-polygon-${index + 1}`,
            label: resolveLabelName(annotation) || `Polygon ${index + 1}`,
            color: annotation?.color || null,
            points,
          };
        })
        .filter(Boolean)
    : [];

  const annotationBoxes = Array.isArray(resultData?.annotations)
    ? resultData.annotations
        .map((annotation, index) => {
          const bbox = Array.isArray(annotation?.bbox) ? annotation.bbox : null;
          if (!bbox || bbox.length < 4) return null;

          return {
            id: annotation?.id ?? `annotation-bbox-${index + 1}`,
            label: resolveLabelName(annotation) || `Box ${index + 1}`,
            color: annotation?.color || null,
            x: Number(bbox[0] || 0),
            y: Number(bbox[1] || 0),
            width: Number(bbox[2] || 0),
            height: Number(bbox[3] || 0),
          };
        })
        .filter(Boolean)
    : [];

  return {
    boxes: [
      ...directBoxes.map((box, index) => ({
        id: box?.id ?? `legacy-bbox-${index + 1}`,
        label: resolveLabelName(box) || `Box ${index + 1}`,
        color: box?.color || null,
        x: Number(box?.x || 0),
        y: Number(box?.y || 0),
        width: Number(box?.width || 0),
        height: Number(box?.height || 0),
      })),
      ...annotationBoxes,
    ],
    polygons: [
      ...directPolygons
        .map((polygon, index) => {
          const points = (polygon?.points || []).map(normalizePoint).filter(Boolean);
          if (points.length < 3) return null;
          return {
            id: polygon?.id ?? `legacy-polygon-${index + 1}`,
            label: resolveLabelName(polygon) || `Polygon ${index + 1}`,
            color: polygon?.color || null,
            points,
          };
        })
        .filter(Boolean),
      ...annotationPolygons,
    ],
  };
};

const countLabelsFromResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") {
    return [];
  }

  const parsedCoco = parseCocoResultData(resultData);
  if (parsedCoco?.annotationType === "classification") {
    return buildLabelStats(
      (parsedCoco.selectedCategories || []).map(
        (category) => category?.name || category?.label,
      ),
    );
  }
  if (parsedCoco?.annotationType === "bounding_box") {
    return buildLabelStats(
      (parsedCoco.boundingBoxes || []).map((box) => box?.label || box?.name),
    );
  }
  if (parsedCoco?.annotationType === "polygon") {
    return buildLabelStats(
      (parsedCoco.polygons || []).map(
        (polygon) => polygon?.label || polygon?.name,
      ),
    );
  }

  if (Array.isArray(resultData?.labels)) {
    return buildLabelStats(
      resultData.labels.map((labelEntry) => resolveLabelName(labelEntry)),
    );
  }

  if (Array.isArray(resultData?.boxes)) {
    return buildLabelStats(
      resultData.boxes.map((boxEntry) => resolveLabelName(boxEntry)),
    );
  }

  if (Array.isArray(resultData?.polygons)) {
    return buildLabelStats(
      resultData.polygons.map((polygonEntry) => resolveLabelName(polygonEntry)),
    );
  }

  if (Array.isArray(resultData?.annotations)) {
    return buildLabelStats(
      resultData.annotations.map((annotationEntry) =>
        resolveLabelName(annotationEntry),
      ),
    );
  }

  return buildLabelStats([resolveLabelName(resultData)]);
};

const resolveAnnotationTypeMeta = (resultData) => {
  const parsedCoco = parseCocoResultData(resultData || {});
  const normalizedType = String(
    parsedCoco?.annotationType || resultData?.type || "",
  )
    .trim()
    .toLowerCase();

  if (normalizedType === "bounding_box" || normalizedType === "bounding-box") {
    return {
      label: "Bounding Box",
      badgeClass: "bg-sky-100 text-sky-700 border-sky-200",
    };
  }

  if (normalizedType === "polygon") {
    return {
      label: "Polygon",
      badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200",
    };
  }

  if (normalizedType === "classification") {
    return {
      label: "Classification",
      badgeClass: "bg-violet-100 text-violet-700 border-violet-200",
    };
  }

  return {
    label: "Unknown",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  };
};

const resolveImagePreviewUrl = (fileUrl) => {
  const normalizedFileUrl = String(fileUrl || "").trim();
  if (!normalizedFileUrl) return "";
  if (/^https?:\/\//i.test(normalizedFileUrl)) return normalizedFileUrl;
  if (normalizedFileUrl.startsWith("data:")) return normalizedFileUrl;

  const origin = String(baseURL || "").trim().replace(/\/$/, "");
  if (!origin) {
    return normalizedFileUrl.startsWith("/")
      ? normalizedFileUrl
      : `/${normalizedFileUrl}`;
  }
  return normalizedFileUrl.startsWith("/")
    ? `${origin}${normalizedFileUrl}`
    : `${origin}/${normalizedFileUrl}`;
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleString();
};

const flattenOverviewApprovedOptions = (overview) => {
  const items = Array.isArray(overview?.items) ? overview.items : [];
  const rows = [];

  items.forEach((item) => {
    const dataItemId = toNumber(item?.dataItemId);
    const options = Array.isArray(item?.approvedOptions) ? item.approvedOptions : [];

    options.forEach((option) => {
      rows.push({
        id: toNumber(option?.annotationId),
        annotationId: toNumber(option?.annotationId),
        dataItemId,
        dataItemFileName: item?.fileName || "",
        dataItemFileUrl: item?.fileUrl || "",
        datasetId: toNumber(item?.datasetId),
        datasetName: item?.datasetName || "",
        taskId: toNumber(item?.representativeAnnotatorTaskId),
        optionTaskId: toNumber(option?.annotatorTaskId),
        annotatorId: toNumber(option?.annotatorId),
        annotatorName: option?.annotatorName || "",
        resultData:
          option?.resultData && typeof option.resultData === "object"
            ? option.resultData
            : {},
        createdAt: option?.latestReviewedAt || null,
        reviewStatus: "APPROVED",
        reviewComment: null,
        requiresSelection: Boolean(item?.requiresSelection),
      });
    });
  });

  return rows;
};

const buildArchivedSelectedRows = (overview, consensusRows = []) => {
  const overviewRows = flattenOverviewApprovedOptions(overview);
  const consensusByDataItemAndTask = new Map();

  (Array.isArray(consensusRows) ? consensusRows : []).forEach((consensusRow) => {
    const dataItemId = toNumber(consensusRow?.dataItemId);
    const taskId = toNumber(consensusRow?.taskId);
    if (dataItemId === null || taskId === null) return;

    const matchKey = `${dataItemId}::${taskId}`;
    const previous = consensusByDataItemAndTask.get(matchKey);
    const previousTime = previous?.decidedAt ? new Date(previous.decidedAt).getTime() : 0;
    const currentTime = consensusRow?.decidedAt
      ? new Date(consensusRow.decidedAt).getTime()
      : 0;

    if (!previous || currentTime >= previousTime) {
      consensusByDataItemAndTask.set(matchKey, consensusRow);
    }
  });

  return overviewRows
    .map((overviewRow) => {
      const dataItemId = toNumber(overviewRow?.dataItemId);
      const annotatorTaskId = toNumber(
        overviewRow?.optionTaskId ?? overviewRow?.taskId,
      );
      if (dataItemId === null || annotatorTaskId === null) return null;

      const matchKey = `${dataItemId}::${annotatorTaskId}`;
      const matchedConsensus = consensusByDataItemAndTask.get(matchKey);
      if (!matchedConsensus) return null;

      return {
        ...overviewRow,
        consensusId: toNumber(matchedConsensus?.id),
        resultData:
          matchedConsensus?.finalResult &&
          typeof matchedConsensus.finalResult === "object"
            ? matchedConsensus.finalResult
            : overviewRow?.resultData,
        createdAt: matchedConsensus?.decidedAt || overviewRow?.createdAt,
        reviewStatus: "SELECTED",
      };
    })
    .filter(Boolean);
};

function ProjectFinalizationPanel({
  projectId,
  projectStatus: projectStatusProp,
  projectDatasets = [],
  onFinalized,
}) {
  const dispatch = useDispatch();
  const [overview, setOverview] = useState(null);
  const [archivedConsensusRows, setArchivedConsensusRows] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [submittingFinalization, setSubmittingFinalization] = useState(false);
  const [error, setError] = useState(null);
  const [draftSelectionByDataItem, setDraftSelectionByDataItem] = useState({});
  const [brokenPreviewByRowKey, setBrokenPreviewByRowKey] = useState({});
  const [imageSizeByRowKey, setImageSizeByRowKey] = useState({});
  const imageElementByRowKeyRef = useRef({});
  const normalizedProjectStatusFromProp = String(projectStatusProp || "")
    .trim()
    .toUpperCase();
  const isArchivedByProp = normalizedProjectStatusFromProp === "ARCHIVED";

  const runProjectSagaAction = useCallback(
    (actionCreator, payload = {}) =>
      new Promise((resolve, reject) => {
        dispatch(
          actionCreator({
            ...payload,
            onSuccess: resolve,
            onError: (message) =>
              reject(new Error(message || "Project request failed")),
          }),
        );
      }),
    [dispatch],
  );

  const fetchProjectFinalizationOverviewViaRedux = useCallback(
    (targetProjectId) =>
      runProjectSagaAction(fetchProjectFinalizationOverviewRequest, {
        projectId: targetProjectId,
      }),
    [runProjectSagaAction],
  );

  const submitProjectFinalizationViaRedux = useCallback(
    (targetProjectId, payload) =>
      runProjectSagaAction(submitProjectFinalizationRequest, {
        projectId: targetProjectId,
        payload,
      }),
    [runProjectSagaAction],
  );

  const fetchProjectArchivedAcceptedConsensusViaRedux = useCallback(
    (datasetIds) =>
      runProjectSagaAction(fetchProjectArchivedAcceptedConsensusRequest, {
        datasetIds,
      }),
    [runProjectSagaAction],
  );

  const updateImageSizeForRow = useCallback((rowKey, imageElement) => {
    if (!rowKey || !imageElement) return;

    const nextSize = {
      width: imageElement.offsetWidth,
      height: imageElement.offsetHeight,
      naturalWidth: imageElement.naturalWidth,
      naturalHeight: imageElement.naturalHeight,
    };

    if (
      !nextSize.width ||
      !nextSize.height ||
      !nextSize.naturalWidth ||
      !nextSize.naturalHeight
    ) {
      return;
    }

    setImageSizeByRowKey((previous) => {
      const current = previous[rowKey];
      if (
        current &&
        current.width === nextSize.width &&
        current.height === nextSize.height &&
        current.naturalWidth === nextSize.naturalWidth &&
        current.naturalHeight === nextSize.naturalHeight
      ) {
        return previous;
      }

      return {
        ...previous,
        [rowKey]: nextSize,
      };
    });
  }, []);

  const allApprovedRows = useMemo(() => {
    if (isArchivedByProp) {
      return archivedConsensusRows;
    }
    return flattenOverviewApprovedOptions(overview);
  }, [archivedConsensusRows, isArchivedByProp, overview]);

  const totalElements = allApprovedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
  const normalizedCurrentPage = Math.min(currentPage, totalPages - 1);

  useEffect(() => {
    if (currentPage !== normalizedCurrentPage) {
      setCurrentPage(normalizedCurrentPage);
    }
  }, [currentPage, normalizedCurrentPage]);

  const currentPageRows = useMemo(() => {
    const start = normalizedCurrentPage * PAGE_SIZE;
    return allApprovedRows.slice(start, start + PAGE_SIZE);
  }, [allApprovedRows, normalizedCurrentPage]);

  const projectStatus =
    normalizedProjectStatusFromProp ||
    String(overview?.projectStatus || "")
      .trim()
      .toUpperCase();
  const isProjectCompleted =
    projectStatus === "ARCHIVED" ||
    Boolean(overview?.alreadyFinalized);
  const isProjectActive = projectStatus === "ACTIVE";
  const projectDatasetIds = useMemo(
    () =>
      (Array.isArray(projectDatasets) ? projectDatasets : [])
        .map((dataset) => toNumber(dataset?.id))
        .filter((datasetId) => datasetId !== null),
    [projectDatasets],
  );

  useEffect(() => {
    const syncAllImageSizes = () => {
      Object.entries(imageElementByRowKeyRef.current).forEach(
        ([rowKey, imageElement]) => {
          updateImageSizeForRow(rowKey, imageElement);
        },
      );
    };

    syncAllImageSizes();

    if (typeof window === "undefined") return undefined;

    const handleWindowResize = () => {
      syncAllImageSizes();
    };
    window.addEventListener("resize", handleWindowResize);

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncAllImageSizes();
      });

      Object.values(imageElementByRowKeyRef.current).forEach((imageElement) => {
        if (!imageElement?.parentElement) return;
        resizeObserver.observe(imageElement.parentElement);
      });
    }

    return () => {
      window.removeEventListener("resize", handleWindowResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [currentPageRows, updateImageSizeForRow]);

  const loadFinalizationData = useCallback(async () => {
    if (!projectId) return;

    setLoadingOverview(true);
    setError(null);
    setBrokenPreviewByRowKey({});
    setImageSizeByRowKey({});
    imageElementByRowKeyRef.current = {};

    try {
      if (isArchivedByProp) {
        const [overviewData, acceptedRows] = await Promise.all([
          fetchProjectFinalizationOverviewViaRedux(projectId),
          fetchProjectArchivedAcceptedConsensusViaRedux(projectDatasetIds),
        ]);
        setOverview(overviewData || null);
        setArchivedConsensusRows(
          buildArchivedSelectedRows(overviewData, acceptedRows),
        );
      } else {
        const data = await fetchProjectFinalizationOverviewViaRedux(projectId);
        setArchivedConsensusRows([]);
        setOverview(data || null);
      }
    } catch (apiError) {
      setError(
        apiError?.response?.data?.message ||
          apiError?.message ||
          "Failed to load project finalization data.",
      );
      setOverview(null);
      setArchivedConsensusRows([]);
    } finally {
      setLoadingOverview(false);
    }
  }, [
    fetchProjectArchivedAcceptedConsensusViaRedux,
    fetchProjectFinalizationOverviewViaRedux,
    isArchivedByProp,
    projectDatasetIds,
    projectId,
  ]);

  useEffect(() => {
    loadFinalizationData();
  }, [loadFinalizationData]);

  const handleToggleAccepted = useCallback((row, nextChecked) => {
    const dataItemKey = toDataItemKey(row?.dataItemId);
    const annotationId = toNumber(row?.annotationId);
    if (!dataItemKey || annotationId === null) return;

    setDraftSelectionByDataItem((previous) => {
      const previousSelection = previous[dataItemKey] ?? null;
      const next = { ...previous };

      if (nextChecked) {
        next[dataItemKey] = annotationId;
        return next;
      }

      if (previousSelection === annotationId) {
        next[dataItemKey] = null;
      }
      return next;
    });
  }, []);

  const handleCompleteProject = useCallback(async () => {
    if (!projectId || submittingFinalization) return;
    if (isProjectCompleted) {
      toast.info("Project is already finalized. Actions are disabled.");
      return;
    }

    setSubmittingFinalization(true);

    try {
      const latestOverview =
        await fetchProjectFinalizationOverviewViaRedux(projectId);

      const allRows = flattenOverviewApprovedOptions(latestOverview);
      const rowsByDataItem = new Map();

      allRows.forEach((row) => {
        const dataItemId = toNumber(row?.dataItemId);
        const annotationId = toNumber(row?.annotationId);

        if (dataItemId === null || annotationId === null) {
          return;
        }

        if (!rowsByDataItem.has(dataItemId)) {
          rowsByDataItem.set(dataItemId, []);
        }

        rowsByDataItem.get(dataItemId).push({
          dataItemId,
          annotationId,
          resultData: row?.resultData && typeof row.resultData === "object" ? row.resultData : {},
          fileGroupKey: resolveFileGroupKey(row),
          fileDisplayName: resolveFileDisplayName(row),
        });
      });

      const selectionsByDataItem = new Map();
      Object.entries(draftSelectionByDataItem).forEach(
        ([dataItemKey, annotationId]) => {
          const dataItemId = toNumber(dataItemKey);
          const selectedAnnotationId = toNumber(annotationId);
          if (dataItemId === null || selectedAnnotationId === null) {
            return;
          }

          const candidateRows = rowsByDataItem.get(dataItemId) || [];
          const selectedRow = candidateRows.find(
            (row) => row.annotationId === selectedAnnotationId,
          );
          if (!selectedRow) {
            return;
          }

          selectionsByDataItem.set(dataItemId, {
            dataItemId,
            annotationId: selectedRow.annotationId,
            fileGroupKey: selectedRow.fileGroupKey,
            fileDisplayName: selectedRow.fileDisplayName,
          });
        },
      );

      const selectionsWithFileInfo = Array.from(selectionsByDataItem.values());
      const selectedByFileGroup = new Map();
      const duplicateFileNames = new Set();

      selectionsWithFileInfo.forEach((selection) => {
        const fileGroupKey = String(selection?.fileGroupKey || "");
        if (!fileGroupKey) return;

        const existingSelection = selectedByFileGroup.get(fileGroupKey);
        if (existingSelection) {
          duplicateFileNames.add(existingSelection.fileDisplayName);
          duplicateFileNames.add(selection.fileDisplayName);
          return;
        }

        selectedByFileGroup.set(fileGroupKey, selection);
      });

      if (duplicateFileNames.size > 0) {
        const preview = Array.from(duplicateFileNames).slice(0, 3);
        const suffix = duplicateFileNames.size > 3 ? "..." : "";
        toast.error(
          `Only one annotation can be finalized per same file. Duplicate selections: ${preview.join(
            ", ",
          )}${suffix}`,
        );
        return;
      }

      const selections = selectionsWithFileInfo.map((selection) => ({
        dataItemId: selection.dataItemId,
        annotationId: selection.annotationId,
      }));

      const confirmed = window.confirm(
        `Complete project finalization with ${selections.length} selection(s)? This action is permanent and you will not be able to select again after completion.`,
      );
      if (!confirmed) return;

      const result = await submitProjectFinalizationViaRedux(projectId, {
        selections,
      });
      toast.success("Project finalization submitted successfully.");

      await loadFinalizationData();
      if (onFinalized) onFinalized(result);
    } catch (apiError) {
      toast.error(
        apiError?.response?.data?.message ||
          apiError?.message ||
          "Failed to complete project finalization.",
      );
    } finally {
      setSubmittingFinalization(false);
    }
  }, [
    draftSelectionByDataItem,
    fetchProjectFinalizationOverviewViaRedux,
    isProjectCompleted,
    loadFinalizationData,
    onFinalized,
    projectId,
    submitProjectFinalizationViaRedux,
    submittingFinalization,
  ]);

  const handleRefreshOverview = useCallback(() => {
    loadFinalizationData();
  }, [loadFinalizationData]);

  const goToPreviousPage = useCallback(() => {
    if (normalizedCurrentPage <= 0) return;
    setCurrentPage((previous) => Math.max(previous - 1, 0));
  }, [normalizedCurrentPage]);

  const goToNextPage = useCallback(() => {
    if (normalizedCurrentPage >= totalPages - 1) return;
    setCurrentPage((previous) => previous + 1);
  }, [normalizedCurrentPage, totalPages]);

  if (loadingOverview) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`finalization-skeleton-${index}`}
              className="h-20 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        <p>{error}</p>
        <button
          onClick={loadFinalizationData}
          className="mt-3 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!isArchivedByProp && !overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        No finalization data available.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Finalization</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleRefreshOverview}
              disabled={
                loadingOverview ||
                submittingFinalization
              }
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Refresh
            </button>
            {!isProjectCompleted && (
              <button
                onClick={handleCompleteProject}
                disabled={
                  submittingFinalization ||
                  loadingOverview ||
                  !overview?.readyForFinalization ||
                  !isProjectActive
                }
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submittingFinalization ? "Submitting..." : "Hoan thanh project"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {currentPageRows.map((row) => {
          const dataItemId = toNumber(row?.dataItemId);
          const dataItemKey = toDataItemKey(dataItemId);
          const annotationId = toNumber(row?.annotationId);
          const rowKey =
            `${dataItemKey || "item"}::${annotationId ?? "annotation"}::${row?.id ?? "row"}`;
          const selectedAnnotationId = toNumber(draftSelectionByDataItem[dataItemKey]);
          const isAccepted =
            annotationId !== null &&
            selectedAnnotationId !== null &&
            selectedAnnotationId === annotationId;
          const showSelectionControl = !isProjectCompleted;
          const canCheck = dataItemId !== null && annotationId !== null;
          const canUncheck = dataItemId !== null;
          const canToggle = isAccepted ? canUncheck : canCheck;
          const labelStats = countLabelsFromResultData(row?.resultData);
          const overlay = extractOverlayFromResultData(row?.resultData);
          const hasOverlayShapes =
            (overlay?.boxes || []).length > 0 || (overlay?.polygons || []).length > 0;
          const previewUrl = resolveImagePreviewUrl(row?.dataItemFileUrl);
          const isPreviewBroken = Boolean(brokenPreviewByRowKey[rowKey]);
          const imageSize = imageSizeByRowKey[rowKey];
          const annotationTypeMeta = resolveAnnotationTypeMeta(row?.resultData);

          return (
            <div
              key={rowKey}
              className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {row?.dataItemFileName || "Unnamed file"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {showSelectionControl ? (
                      <>
                        Annotator: {row?.annotatorName || "N/A"} | Reviewed:{" "}
                        {formatDateTime(row?.createdAt)}
                      </>
                    ) : (
                      <>Decided: {formatDateTime(row?.createdAt)}</>
                    )}
                  </p>
                </div>

                {showSelectionControl ? (
                  <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isAccepted}
                      onChange={(event) => handleToggleAccepted(row, event.target.checked)}
                      disabled={!canToggle || submittingFinalization}
                    />
                    <span>{isAccepted ? "Selected" : "Select"}</span>
                  </label>
                ) : (
                  <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                    Selected
                  </span>
                )}
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2">
                <div className="overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                  <div className="relative h-72 w-full bg-slate-100 md:h-80">
                    {previewUrl && !isPreviewBroken ? (
                      <>
                        <img
                          ref={(element) => {
                            if (!element) {
                              delete imageElementByRowKeyRef.current[rowKey];
                              return;
                            }

                            imageElementByRowKeyRef.current[rowKey] = element;
                            if (element.complete && element.naturalWidth > 0) {
                              updateImageSizeForRow(rowKey, element);
                            }
                          }}
                          src={previewUrl}
                          alt={row?.dataItemFileName || "Data item preview"}
                          className="absolute inset-0 h-full w-full bg-slate-100 object-contain"
                          onLoad={(event) => {
                            updateImageSizeForRow(rowKey, event.currentTarget);
                          }}
                          onError={() =>
                            setBrokenPreviewByRowKey((previous) => ({
                              ...previous,
                              [rowKey]: true,
                            }))
                          }
                        />
                        {hasOverlayShapes && imageSize && (
                          <BBoxOverlay
                            boxes={overlay.boxes}
                            polygons={overlay.polygons}
                            imgSize={imageSize}
                            zoomScale={1}
                          />
                        )}
                        {!hasOverlayShapes && (
                          <div className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-600">
                            No drawable shape in this annotation
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex h-72 items-center justify-center bg-slate-100 px-3 text-center text-xs font-semibold text-slate-500 md:h-80">
                        No image preview
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5">
                    <p className="text-xs text-slate-500">Labels</p>
                    {labelStats.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {labelStats.map((labelStat) => (
                          <span
                            key={`${rowKey}-${labelStat.name}`}
                            className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                          >
                            {labelStat.name}
                            {labelStat.count > 1 ? ` x${labelStat.count}` : ""}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">
                        No label name found in this annotation.
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5">
                    <p className="text-xs text-slate-500">Annotation type</p>
                    <span
                      className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${annotationTypeMeta.badgeClass}`}
                    >
                      {annotationTypeMeta.label}
                    </span>
                  </div>
                </div>
              </div>

              <details className="mt-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                  View result data
                </summary>
                <pre className="mt-2 overflow-x-auto text-[11px] leading-relaxed text-slate-700">
                  {JSON.stringify(row?.resultData || {}, null, 2)}
                </pre>
              </details>
            </div>
          );
        })}

        {!currentPageRows.length && (
          <div className="rounded-xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            {isProjectCompleted
              ? "No selected annotations found."
              : "No approved annotations found."}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          onClick={goToPreviousPage}
          disabled={
            normalizedCurrentPage <= 0 ||
            loadingOverview ||
            submittingFinalization
          }
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <button
          onClick={goToNextPage}
          disabled={
            normalizedCurrentPage >= totalPages - 1 ||
            loadingOverview ||
            submittingFinalization
          }
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default ProjectFinalizationPanel;
