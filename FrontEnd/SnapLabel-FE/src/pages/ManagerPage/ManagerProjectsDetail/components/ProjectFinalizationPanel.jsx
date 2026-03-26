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

const buildRowIdentityKey = (row, fallbackIndex = 0) => {
  const dataItemKey = toDataItemKey(row?.dataItemId) || `data-item-${fallbackIndex + 1}`;
  const annotationId = toNumber(row?.annotationId);
  const optionTaskId = toNumber(row?.optionTaskId ?? row?.taskId);
  const annotatorId = toNumber(row?.annotatorId);

  const stableTail =
    optionTaskId !== null
      ? `task-${optionTaskId}`
      : annotatorId !== null
        ? `annotator-${annotatorId}`
        : `index-${fallbackIndex + 1}`;

  return `${dataItemKey}::annotation-${annotationId ?? "unknown"}::${stableTail}`;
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

const normalizeColorKey = (value) => String(value || "").trim().toLowerCase();

const hslToHexColor = (hue, saturation, lightness) => {
  const normalizedHue = ((Number(hue) % 360) + 360) % 360;
  const normalizedSaturation = Math.max(0, Math.min(100, Number(saturation))) / 100;
  const normalizedLightness = Math.max(0, Math.min(100, Number(lightness))) / 100;

  const chroma =
    (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const hueSegment = normalizedHue / 60;
  const secondary = chroma * (1 - Math.abs((hueSegment % 2) - 1));
  const match = normalizedLightness - chroma / 2;

  let redPrime = 0;
  let greenPrime = 0;
  let bluePrime = 0;

  if (hueSegment >= 0 && hueSegment < 1) {
    redPrime = chroma;
    greenPrime = secondary;
  } else if (hueSegment >= 1 && hueSegment < 2) {
    redPrime = secondary;
    greenPrime = chroma;
  } else if (hueSegment >= 2 && hueSegment < 3) {
    greenPrime = chroma;
    bluePrime = secondary;
  } else if (hueSegment >= 3 && hueSegment < 4) {
    greenPrime = secondary;
    bluePrime = chroma;
  } else if (hueSegment >= 4 && hueSegment < 5) {
    redPrime = secondary;
    bluePrime = chroma;
  } else {
    redPrime = chroma;
    bluePrime = secondary;
  }

  const toHexChannel = (channel) =>
    Math.round((channel + match) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHexChannel(redPrime)}${toHexChannel(greenPrime)}${toHexChannel(bluePrime)}`;
};

const hashText = (value) => {
  const text = String(value || "");
  let hash = 0;

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }

  return hash;
};

const generateDistinctColor = (seed, usedColorKeys) => {
  const baseHash = hashText(seed || "overlay-color");

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const hue = (baseHash + attempt * 47) % 360;
    const saturation = 68 + ((baseHash + attempt * 17) % 24);
    const lightness = 42 + ((baseHash + attempt * 13) % 16);
    const candidate = hslToHexColor(hue, saturation, lightness);
    const candidateKey = normalizeColorKey(candidate);

    if (candidateKey && !usedColorKeys.has(candidateKey)) {
      return candidate;
    }
  }

  return "#0ea5e9";
};

const resolveDistinctOverlayColor = (originalColor, usedColorKeys, seed) => {
  const originalColorKey = normalizeColorKey(originalColor);
  if (originalColorKey && !usedColorKeys.has(originalColorKey)) {
    usedColorKeys.add(originalColorKey);
    return originalColor;
  }

  const generatedColor = generateDistinctColor(seed, usedColorKeys);
  const generatedColorKey = normalizeColorKey(generatedColor);
  if (generatedColorKey) {
    usedColorKeys.add(generatedColorKey);
  }
  return generatedColor;
};

const buildMergedOverlayForRows = (rows = [], visibleRowKeys = null) => {
  const usedColorKeys = new Set();
  const visibleRowKeySet = visibleRowKeys instanceof Set ? visibleRowKeys : null;
  const boxes = [];
  const polygons = [];

  (Array.isArray(rows) ? rows : []).forEach((row, rowIndex) => {
    const rowKey = row?.__rowKey || `row-${rowIndex + 1}`;
    const overlay =
      row?.overlay && typeof row.overlay === "object"
        ? row.overlay
        : extractOverlayFromResultData(row?.resultData);

    (Array.isArray(overlay?.boxes) ? overlay.boxes : []).forEach((box, boxIndex) => {
      const resolvedBox = {
        ...box,
        id: `${rowKey}::box::${box?.id ?? boxIndex + 1}`,
        color: resolveDistinctOverlayColor(
          box?.color,
          usedColorKeys,
          `${rowKey}::box::${box?.id ?? boxIndex + 1}`,
        ),
      };

      if (!visibleRowKeySet || visibleRowKeySet.has(rowKey)) {
        boxes.push(resolvedBox);
      }
    });

    (Array.isArray(overlay?.polygons) ? overlay.polygons : []).forEach(
      (polygon, polygonIndex) => {
        const resolvedPolygon = {
          ...polygon,
          id: `${rowKey}::polygon::${polygon?.id ?? polygonIndex + 1}`,
          color: resolveDistinctOverlayColor(
            polygon?.color,
            usedColorKeys,
            `${rowKey}::polygon::${polygon?.id ?? polygonIndex + 1}`,
          ),
        };

        if (!visibleRowKeySet || visibleRowKeySet.has(rowKey)) {
          polygons.push(resolvedPolygon);
        }
      },
    );
  });

  return { boxes, polygons };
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
  const [overlayVisibilityByRowKey, setOverlayVisibilityByRowKey] = useState({});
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

  const allApprovedRowsWithKeys = useMemo(
    () =>
      allApprovedRows.map((row, index) => ({
        ...row,
        __rowKey: buildRowIdentityKey(row, index),
      })),
    [allApprovedRows],
  );

  const groupedApprovedRows = useMemo(() => {
    const groupedRows = [];
    const groupedByKey = new Map();

    allApprovedRowsWithKeys.forEach((row, index) => {
      const fileGroupKey = resolveFileGroupKey(row);
      const dataItemKey = toDataItemKey(row?.dataItemId);
      const groupKey =
        fileGroupKey ||
        (dataItemKey ? `data-item::${dataItemKey}` : `row::${row.__rowKey || index}`);

      if (!groupedByKey.has(groupKey)) {
        const nextGroup = {
          key: groupKey,
          dataItemFileName: row?.dataItemFileName || "",
          dataItemFileUrl: row?.dataItemFileUrl || "",
          rows: [],
        };
        groupedByKey.set(groupKey, nextGroup);
        groupedRows.push(nextGroup);
      }

      const group = groupedByKey.get(groupKey);
      group.rows.push(row);
      if (!group.dataItemFileName && row?.dataItemFileName) {
        group.dataItemFileName = row.dataItemFileName;
      }
      if (!group.dataItemFileUrl && row?.dataItemFileUrl) {
        group.dataItemFileUrl = row.dataItemFileUrl;
      }
    });

    return groupedRows;
  }, [allApprovedRowsWithKeys]);

  const totalElements = groupedApprovedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
  const normalizedCurrentPage = Math.min(currentPage, totalPages - 1);

  useEffect(() => {
    if (currentPage !== normalizedCurrentPage) {
      setCurrentPage(normalizedCurrentPage);
    }
  }, [currentPage, normalizedCurrentPage]);

  const currentPageGroups = useMemo(() => {
    const start = normalizedCurrentPage * PAGE_SIZE;
    return groupedApprovedRows.slice(start, start + PAGE_SIZE);
  }, [groupedApprovedRows, normalizedCurrentPage]);

  useEffect(() => {
    const activeRowKeys = new Set(
      allApprovedRowsWithKeys
        .map((row) => row?.__rowKey)
        .filter((rowKey) => typeof rowKey === "string" && rowKey.length > 0),
    );

    setOverlayVisibilityByRowKey((previous) => {
      const next = {};
      let changed = false;

      activeRowKeys.forEach((rowKey) => {
        if (Object.prototype.hasOwnProperty.call(previous, rowKey)) {
          next[rowKey] = Boolean(previous[rowKey]);
          return;
        }

        next[rowKey] = true;
        changed = true;
      });

      Object.keys(previous).forEach((rowKey) => {
        if (!activeRowKeys.has(rowKey)) {
          changed = true;
        }
      });

      if (!changed && Object.keys(next).length === Object.keys(previous).length) {
        return previous;
      }

      return next;
    });
  }, [allApprovedRowsWithKeys]);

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
  }, [currentPageGroups, updateImageSizeForRow]);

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

  const handleToggleOverlayVisibility = useCallback((rowKey, nextVisible) => {
    if (!rowKey) return;
    setOverlayVisibilityByRowKey((previous) => ({
      ...previous,
      [rowKey]: Boolean(nextVisible),
    }));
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
        {currentPageGroups.map((group, groupIndex) => {
          const fallbackGroupKey =
            group?.rows?.[0]?.__rowKey || `group-${normalizedCurrentPage}-${groupIndex}`;
          const groupKey = group?.key || `group::${fallbackGroupKey}`;
          const showSelectionControl = !isProjectCompleted;
          const rowViews = (Array.isArray(group?.rows) ? group.rows : []).map((row) => {
            const overlay = extractOverlayFromResultData(row?.resultData);
            const labelStats = countLabelsFromResultData(row?.resultData);
            const hasOverlayShapes =
              (overlay?.boxes || []).length > 0 || (overlay?.polygons || []).length > 0;

            return {
              ...row,
              overlay,
              labelStats,
              hasOverlayShapes,
            };
          });

          const visibleOverlayRowKeys = new Set(
            rowViews
              .filter(
                (rowView) =>
                  rowView.hasOverlayShapes &&
                  (showSelectionControl
                    ? overlayVisibilityByRowKey[rowView.__rowKey] !== false
                    : true),
              )
              .map((rowView) => rowView.__rowKey),
          );
          const mergedOverlay = buildMergedOverlayForRows(
            rowViews,
            visibleOverlayRowKeys,
          );
          const hasMergedOverlayShapes =
            mergedOverlay.boxes.length > 0 || mergedOverlay.polygons.length > 0;
          const totalShapeCount = rowViews.reduce(
            (total, rowView) =>
              total +
              (rowView?.overlay?.boxes || []).length +
              (rowView?.overlay?.polygons || []).length,
            0,
          );
          const annotationTypeMeta = resolveAnnotationTypeMeta(rowViews[0]?.resultData);

          const previewUrl = resolveImagePreviewUrl(group?.dataItemFileUrl);
          const isPreviewBroken = Boolean(brokenPreviewByRowKey[groupKey]);
          const imageSize = imageSizeByRowKey[groupKey];

          return (
            <div
              key={groupKey}
              className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {group?.dataItemFileName || "Unnamed file"}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-xs text-slate-500">Type:</span>
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${annotationTypeMeta.badgeClass}`}
                    >
                      {annotationTypeMeta.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                  <div className="relative h-72 w-full bg-slate-100 md:h-80">
                    {previewUrl && !isPreviewBroken ? (
                      <>
                        <img
                          ref={(element) => {
                            if (!element) {
                              delete imageElementByRowKeyRef.current[groupKey];
                              return;
                            }

                            imageElementByRowKeyRef.current[groupKey] = element;
                            if (element.complete && element.naturalWidth > 0) {
                              updateImageSizeForRow(groupKey, element);
                            }
                          }}
                          src={previewUrl}
                          alt={group?.dataItemFileName || "Data item preview"}
                          className="absolute inset-0 h-full w-full bg-slate-100 object-contain"
                          onLoad={(event) => {
                            updateImageSizeForRow(groupKey, event.currentTarget);
                          }}
                          onError={() =>
                            setBrokenPreviewByRowKey((previous) => ({
                              ...previous,
                              [groupKey]: true,
                            }))
                          }
                        />

                        {hasMergedOverlayShapes && imageSize && (
                          <BBoxOverlay
                            boxes={mergedOverlay.boxes}
                            polygons={mergedOverlay.polygons}
                            imgSize={imageSize}
                            zoomScale={1}
                          />
                        )}

                        {!hasMergedOverlayShapes && totalShapeCount === 0 && (
                          <div className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-600">
                            No drawable shape in these annotations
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

                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                  <div className="space-y-2">
                    {rowViews.map((rowView) => {
                      const dataItemId = toNumber(rowView?.dataItemId);
                      const dataItemKey = toDataItemKey(dataItemId);
                      const annotationId = toNumber(rowView?.annotationId);
                      const selectedAnnotationId = toNumber(
                        draftSelectionByDataItem[dataItemKey],
                      );
                      const isAccepted =
                        annotationId !== null &&
                        selectedAnnotationId !== null &&
                        selectedAnnotationId === annotationId;
                      const canCheck = dataItemId !== null && annotationId !== null;
                      const canUncheck = dataItemId !== null;
                      const canToggleSelection = isAccepted ? canUncheck : canCheck;
                      const isOverlayVisible =
                        overlayVisibilityByRowKey[rowView.__rowKey] !== false;
                      const isSelectedInCompletedMode =
                        String(rowView?.reviewStatus || "").trim().toUpperCase() ===
                        "SELECTED";

                      return (
                        <div
                          key={rowView.__rowKey}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {rowView?.annotatorName || "N/A"}
                            </p>
                            <div className="flex items-center gap-2">
                              {showSelectionControl ? (
                                <>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isOverlayVisible}
                                    aria-label={`Toggle overlay for ${rowView?.annotatorName || "annotator"}`}
                                    onClick={() =>
                                      handleToggleOverlayVisibility(
                                        rowView.__rowKey,
                                        !isOverlayVisible,
                                      )
                                    }
                                    disabled={!rowView.hasOverlayShapes}
                                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                                      rowView.hasOverlayShapes
                                        ? isOverlayVisible
                                          ? "bg-emerald-500"
                                          : "bg-slate-300"
                                        : "cursor-not-allowed bg-slate-200 opacity-60"
                                    }`}
                                  >
                                    <span
                                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                        isOverlayVisible ? "translate-x-5" : "translate-x-1"
                                      }`}
                                    />
                                  </button>

                                  <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700">
                                    <input
                                      type="checkbox"
                                      checked={isAccepted}
                                      onChange={(event) =>
                                        handleToggleAccepted(rowView, event.target.checked)
                                      }
                                      disabled={!canToggleSelection || submittingFinalization}
                                    />
                                    <span>{isAccepted ? "Selected" : "Select"}</span>
                                  </label>
                                </>
                              ) : (
                                <span
                                  className={`inline-flex items-center rounded-lg border px-2 py-1 text-xs font-semibold ${
                                    isSelectedInCompletedMode
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : "border-slate-200 bg-slate-50 text-slate-600"
                                  }`}
                                >
                                  {isSelectedInCompletedMode ? "Selected" : "Archived"}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {rowView.labelStats.length > 0 ? (
                              rowView.labelStats.map((labelStat) => (
                                <span
                                  key={`${rowView.__rowKey}-${labelStat.name}`}
                                  className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                                >
                                  {labelStat.name}
                                  {labelStat.count > 1 ? ` x${labelStat.count}` : ""}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">No label</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {!currentPageGroups.length && (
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
