const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

const toNonNegativeNumber = (value, fallback = 0) =>
  Math.max(0, toNumber(value, fallback));

const pickPositiveNumber = (...candidates) => {
  for (const value of candidates) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
};

const resolveImageDimensions = (item) => {
  const metadata = item?.metadata;
  const meta =
    metadata && typeof metadata === "object" ? metadata : {};

  const width = pickPositiveNumber(
    item?.imageWidth,
    item?.naturalWidth,
    item?.width,
    item?.image?.width,
    meta?.imageWidth,
    meta?.naturalWidth,
    meta?.width,
  );
  const height = pickPositiveNumber(
    item?.imageHeight,
    item?.naturalHeight,
    item?.height,
    item?.image?.height,
    meta?.imageHeight,
    meta?.naturalHeight,
    meta?.height,
  );

  if (!width || !height) return null;
  return { width, height };
};

const clampPointToImageBounds = (point, imageDimensions) => {
  const x = toNonNegativeNumber(point?.x);
  const y = toNonNegativeNumber(point?.y);
  if (!imageDimensions) return { x, y };

  const maxX = Math.max(0, imageDimensions.width - 1);
  const maxY = Math.max(0, imageDimensions.height - 1);
  return {
    x: clampValue(x, 0, maxX),
    y: clampValue(y, 0, maxY),
  };
};

const normalizeCocoBbox = (bboxLike, imageDimensions) => {
  const rawX = toNonNegativeNumber(bboxLike?.x);
  const rawY = toNonNegativeNumber(bboxLike?.y);
  const rawWidth = toNonNegativeNumber(bboxLike?.width);
  const rawHeight = toNonNegativeNumber(bboxLike?.height);
  if (!imageDimensions) return [rawX, rawY, rawWidth, rawHeight];

  const maxX = Math.max(0, imageDimensions.width - 1);
  const maxY = Math.max(0, imageDimensions.height - 1);
  const x = clampValue(rawX, 0, maxX);
  const y = clampValue(rawY, 0, maxY);
  const width = clampValue(rawWidth, 0, Math.max(0, imageDimensions.width - x));
  const height = clampValue(
    rawHeight,
    0,
    Math.max(0, imageDimensions.height - y),
  );
  return [x, y, width, height];
};

const normalizeLabelRecord = (label) => {
  if (!label || typeof label !== "object") return null;
  const id =
    label.id ??
    label.labelId ??
    label.categoryId ??
    label.category_id ??
    null;
  if (id === null || id === undefined) return null;

  return {
    id,
    name:
      label.name ||
      label.labelName ||
      label.label ||
      label.categoryName ||
      `Label #${id}`,
    color: label.color || null,
  };
};

const buildLabelLookup = (labelSchema = []) => {
  const byId = new Map();
  const byName = new Map();

  (labelSchema || []).forEach((schema) => {
    (schema?.labels || []).forEach((label) => {
      const normalized = normalizeLabelRecord(label);
      if (!normalized) return;
      byId.set(String(normalized.id), normalized);
      byName.set(String(normalized.name).toLowerCase(), normalized);
    });
  });

  return { byId, byName };
};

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

const normalizePoints = (points = []) =>
  (Array.isArray(points) ? points : [])
    .map((point) => normalizePoint(point))
    .filter(Boolean);

const pointsToFlatSegmentation = (points = []) =>
  points.flatMap((point) => [toNumber(point?.x), toNumber(point?.y)]);

const polygonArea = (points = []) => {
  if (!Array.isArray(points) || points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    area += toNumber(current?.x) * toNumber(next?.y);
    area -= toNumber(next?.x) * toNumber(current?.y);
  }
  return Math.abs(area / 2);
};

const polygonBbox = (points = []) => {
  if (!Array.isArray(points) || points.length < 3) return [0, 0, 0, 0];
  const xs = points.map((point) => toNumber(point?.x));
  const ys = points.map((point) => toNumber(point?.y));
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return [minX, minY, maxX - minX, maxY - minY];
};

const segmentationToPoints = (segmentation) => {
  if (!Array.isArray(segmentation) || segmentation.length === 0) return [];
  const flat = Array.isArray(segmentation[0]) ? segmentation[0] : segmentation;
  if (!Array.isArray(flat)) return [];
  const points = [];
  for (let i = 0; i < flat.length - 1; i += 2) {
    points.push({ x: toNumber(flat[i]), y: toNumber(flat[i + 1]) });
  }
  return points;
};

const buildAttributes = ({ name, color }) => {
  const attributes = {};
  if (String(name || "").trim()) attributes.name = String(name).trim();
  if (String(color || "").trim()) attributes.color = String(color).trim();
  return Object.keys(attributes).length > 0 ? attributes : undefined;
};

const dedupe = (arr = []) => Array.from(new Set(arr.map((value) => String(value)))).map(Number);
const DEFAULT_BOX_COLOR = "#3b82f6";
const DEFAULT_POLYGON_COLOR = "#10b981";

const isValidShapeLabel = (shape, item, byId) =>
  String(shape?.itemId) === String(item?.id) &&
  shape?.labelId !== null &&
  shape?.labelId !== undefined &&
  byId.has(String(shape.labelId));

const buildAnnotationIdentity = (shape, fallbackId) => {
  const annotationId = Number(shape?.id);
  return {
    id: Number.isFinite(annotationId) ? annotationId : fallbackId,
  };
};

const resolveAnnotationCategory = (annotation, categoryById) =>
  resolveCategory(
    annotation?.labelId ?? annotation?.category_id ?? annotation?.categoryId,
    annotation?.label || annotation?.name || annotation?.attributes?.name || null,
    annotation?.color || annotation?.attributes?.color || null,
    categoryById,
  );

const annotationToBoundingBox = (annotation, index, categoryById) => {
  const bbox = Array.isArray(annotation?.bbox) ? annotation.bbox : null;
  if (!bbox || bbox.length < 4) return null;

  const category = resolveAnnotationCategory(annotation, categoryById);
  return {
    id: annotation.id ?? `bbox-${index + 1}`,
    labelId: category.id,
    label: category.name,
    name: annotation?.attributes?.name || annotation?.name || category.name,
    color: category.color || DEFAULT_BOX_COLOR,
    x: toNumber(bbox[0]),
    y: toNumber(bbox[1]),
    width: toNumber(bbox[2]),
    height: toNumber(bbox[3]),
  };
};

const annotationToPolygon = (annotation, index, categoryById) => {
  const pointsFromPairs = normalizePoints(annotation?.points);
  const pointsFromSegmentation = segmentationToPoints(annotation?.segmentation);
  const points =
    pointsFromPairs.length >= 3 ? pointsFromPairs : pointsFromSegmentation;
  if (points.length < 3) return null;

  const category = resolveAnnotationCategory(annotation, categoryById);
  return {
    id: annotation.id ?? `polygon-${index + 1}`,
    labelId: category.id,
    label: category.name,
    name: annotation?.attributes?.name || annotation?.name || category.name,
    color: category.color || DEFAULT_POLYGON_COLOR,
    points,
  };
};

const mapAnnotations = (annotations, mapper, categoryById) =>
  (Array.isArray(annotations) ? annotations : [])
    .map((annotation, index) => mapper(annotation, index, categoryById))
    .filter(Boolean);

const extractCategoryIdsFromAnnotations = (annotations = []) =>
  dedupe(
    (Array.isArray(annotations) ? annotations : [])
      .map(
        (annotation) =>
          annotation?.category_id ??
          annotation?.categoryId ??
          annotation?.labelId ??
          null,
      )
      .filter((labelId) => labelId !== null && labelId !== undefined),
  );

// Dựng payload classification theo chuẩn COCO rút gọn (danh sách labelIds).
export const buildCocoClassificationResult = (
  item,
  selectedLabels = [],
  labelSchema = [],
) => {
  const { byId } = buildLabelLookup(labelSchema);
  const labelIds = dedupe(
    (selectedLabels || [])
      .map((selected) => selected?.labelId)
      .filter((labelId) => labelId !== null && labelId !== undefined)
      .filter((labelId) => byId.has(String(labelId))),
  );

  return {
    labelIds,
  };
};

// Dựng payload bounding_box theo COCO (annotations chứa bbox/area/attributes).
export const buildCocoBoundingBoxResult = (
  item,
  boxes = [],
  labelSchema = [],
) => {
  const { byId } = buildLabelLookup(labelSchema);
  const imageDimensions = resolveImageDimensions(item);
  const annotations = (boxes || [])
    .filter(
      (box) => isValidShapeLabel(box, item, byId),
    )
    .map((box, index) => {
      const category = byId.get(String(box.labelId));
      const attributes = buildAttributes({
        name: box.name || category?.name || "",
        color: box.color || category?.color || "",
      });
      const bbox = normalizeCocoBbox(box, imageDimensions);
      return {
        ...buildAnnotationIdentity(box, index + 1),
        segmentation: [],
        area: Math.max(0, bbox[2] * bbox[3]),
        bbox,
        iscrowd: 0,
        ...(attributes ? { attributes } : {}),
      };
    });

  return {
    annotations,
  };
};

// Dựng payload polygon theo COCO (segmentation + bbox + area).
export const buildCocoPolygonResult = (
  item,
  polygons = [],
  labelSchema = [],
) => {
  const { byId } = buildLabelLookup(labelSchema);
  const imageDimensions = resolveImageDimensions(item);
  const annotations = (polygons || [])
    .filter(
      (polygon) =>
        isValidShapeLabel(polygon, item, byId) &&
        Array.isArray(polygon?.points) &&
        polygon.points.length >= 3,
    )
    .map((polygon, index) => {
      const category = byId.get(String(polygon.labelId));
      const points = normalizePoints(polygon.points).map((point) =>
        clampPointToImageBounds(point, imageDimensions),
      );
      const attributes = buildAttributes({
        name: polygon.name || category?.name || "",
        color: polygon.color || category?.color || "",
      });
      const segmentationFlat = pointsToFlatSegmentation(points);
      const bbox = polygonBbox(points);
      return {
        ...buildAnnotationIdentity(polygon, index + 1),
        segmentation: [segmentationFlat],
        area: polygonArea(points),
        bbox,
        iscrowd: 0,
        ...(attributes ? { attributes } : {}),
      };
    });

  return {
    annotations,
  };
};

const buildCategoryLookup = (resultData, externalLabelById = new Map()) => {
  const byId = new Map();

  (resultData?.categories || []).forEach((category) => {
    const normalized = normalizeLabelRecord(category);
    if (!normalized) return;
    byId.set(String(normalized.id), normalized);
  });

  externalLabelById.forEach((rawLabel, key) => {
    const normalized = normalizeLabelRecord(rawLabel);
    if (!normalized) return;
    if (!byId.has(String(key))) {
      byId.set(String(key), normalized);
    }
  });

  return byId;
};

const resolveCategory = (
  labelId,
  fallbackLabel,
  fallbackColor,
  categoryById,
) => {
  const found = labelId !== null && labelId !== undefined
    ? categoryById.get(String(labelId))
    : null;
  const id = labelId ?? found?.id ?? null;
  const name = fallbackLabel || found?.name || (id !== null ? `Label #${id}` : "Unknown");
  const color = fallbackColor || found?.color || null;
  return { id, name, color };
};

const parseCompactClassification = (resultData, categoryById) => {
  const labelIds = Array.isArray(resultData?.labelIds)
    ? resultData.labelIds
    : Array.isArray(resultData?.image_labels)
      ? resultData.image_labels
      : extractCategoryIdsFromAnnotations(resultData?.annotations);
  const selectedCategories = labelIds
    .map((labelId) => resolveCategory(labelId, null, null, categoryById))
    .filter((category) => category.id !== null && category.id !== undefined);

  return {
    annotationType: "classification",
    selectedCategories,
    boundingBoxes: [],
    polygons: [],
  };
};

const parseCompactBoundingBox = (resultData, categoryById) => {
  const boundingBoxes = mapAnnotations(
    resultData?.annotations,
    annotationToBoundingBox,
    categoryById,
  );

  return {
    annotationType: "bounding_box",
    selectedCategories: [],
    boundingBoxes,
    polygons: [],
  };
};

const parseCompactPolygon = (resultData, categoryById) => {
  const polygons = mapAnnotations(
    resultData?.annotations,
    annotationToPolygon,
    categoryById,
  );

  return {
    annotationType: "polygon",
    selectedCategories: [],
    boundingBoxes: [],
    polygons,
  };
};

const parseLegacyBoundingBox = (resultData, categoryById) => {
  const source = Array.isArray(resultData?.boxes)
    ? resultData.boxes
    : resultData?.x !== undefined &&
        resultData?.y !== undefined &&
        resultData?.width !== undefined &&
        resultData?.height !== undefined
      ? [resultData]
      : [];
  if (!source.length) return null;

  const boundingBoxes = source
    .map((box, index) => {
      const category = resolveCategory(
        box.labelId ?? box.category_id ?? box.categoryId,
        box.label || box.name || null,
        box.color || null,
        categoryById,
      );
      return {
        id: box.id ?? `bbox-${index + 1}`,
        labelId: category.id,
        label: category.name,
        name: box.name || category.name,
        color: category.color || "#3b82f6",
        x: toNumber(box.x),
        y: toNumber(box.y),
        width: toNumber(box.width),
        height: toNumber(box.height),
      };
    })
    .filter(Boolean);

  return {
    annotationType: "bounding_box",
    selectedCategories: [],
    boundingBoxes,
    polygons: [],
  };
};

const parseLegacyPolygon = (resultData, categoryById) => {
  const source = Array.isArray(resultData?.polygons)
    ? resultData.polygons
    : Array.isArray(resultData?.points)
      ? [resultData]
      : [];
  if (!source.length) return null;

  const polygons = source
    .map((polygon, index) => {
      const points = normalizePoints(polygon.points);
      if (points.length < 3) return null;
      const category = resolveCategory(
        polygon.labelId ?? polygon.category_id ?? polygon.categoryId,
        polygon.label || polygon.name || null,
        polygon.color || null,
        categoryById,
      );
      return {
        id: polygon.id ?? `polygon-${index + 1}`,
        labelId: category.id,
        label: category.name,
        name: polygon.name || category.name,
        color: category.color || "#10b981",
        points,
      };
    })
    .filter(Boolean);

  return {
    annotationType: "polygon",
    selectedCategories: [],
    boundingBoxes: [],
    polygons,
  };
};

const parseLegacyClassification = (resultData, categoryById) => {
  const labelIdsFromCompact = Array.isArray(resultData?.labelIds)
    ? resultData.labelIds
    : [];
  const labelIdsFromLabels = Array.isArray(resultData?.labels)
    ? resultData.labels
        .map(
          (label) =>
            label?.labelId ??
            label?.id ??
            label?.category_id ??
            label?.categoryId ??
            null,
        )
        .filter((labelId) => labelId !== null && labelId !== undefined)
    : [];
  const labelIdsFromImageLabels = Array.isArray(resultData?.image_labels)
    ? resultData.image_labels
    : [];
  const labelIdsFromAnnotations = extractCategoryIdsFromAnnotations(
    resultData?.annotations,
  );
  const labelIdSet = new Set([
    ...labelIdsFromCompact,
    ...labelIdsFromLabels,
    ...labelIdsFromImageLabels,
    ...labelIdsFromAnnotations,
  ]);

  if (labelIdSet.size === 0 && resultData?.label) {
    const byName = new Map();
    categoryById.forEach((category) => {
      byName.set(String(category.name).toLowerCase(), category.id);
    });
    const idFromName = byName.get(String(resultData.label).toLowerCase());
    if (idFromName !== undefined) labelIdSet.add(idFromName);
  }

  if (labelIdSet.size === 0 && !resultData?.label) {
    return null;
  }

  const selectedCategories = [...labelIdSet]
    .map((labelId) =>
      resolveCategory(labelId, resultData?.label || null, null, categoryById),
    )
    .filter((category) => category.id !== null && category.id !== undefined);

  return {
    annotationType: "classification",
    selectedCategories,
    boundingBoxes: [],
    polygons: [],
  };
};

const parseCocoDatasetStyle = (resultData, categoryById) => {
  const annotations = Array.isArray(resultData?.annotations)
    ? resultData.annotations
    : [];
  const task = String(resultData?.task || "").toLowerCase();
  const hasPolygon = annotations.some(
    (annotation) =>
      normalizePoints(annotation?.points).length >= 3 ||
      segmentationToPoints(annotation?.segmentation).length >= 3,
  );
  const hasBbox = annotations.some(
    (annotation) =>
      Array.isArray(annotation?.bbox) &&
      annotation.bbox.length >= 4 &&
      toNumber(annotation.bbox[2]) > 0 &&
      toNumber(annotation.bbox[3]) > 0,
  );

  if (task === "polygon" || (!task && hasPolygon)) {
    const polygons = mapAnnotations(
      annotations,
      annotationToPolygon,
      categoryById,
    );
    return {
      annotationType: "polygon",
      selectedCategories: [],
      boundingBoxes: [],
      polygons,
    };
  }

  if (task === "bounding_box" || (!task && hasBbox)) {
    const boundingBoxes = mapAnnotations(
      annotations,
      annotationToBoundingBox,
      categoryById,
    );
    return {
      annotationType: "bounding_box",
      selectedCategories: [],
      boundingBoxes,
      polygons: [],
    };
  }

  const imageLabels = Array.isArray(resultData?.image_labels)
    ? resultData.image_labels
    : extractCategoryIdsFromAnnotations(annotations);
  const selectedCategories = imageLabels
    .map((labelId) => resolveCategory(labelId, null, null, categoryById))
    .filter((category) => category.id !== null && category.id !== undefined);

  return {
    annotationType: "classification",
    selectedCategories,
    boundingBoxes: [],
    polygons: [],
  };
};

// Kiểm tra resultData có mang cấu trúc COCO/COCO-like hay không.
export const isCocoResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") return false;
  if (String(resultData.format || "").toLowerCase() === "coco") return true;
  if (String(resultData.type || "").trim()) return true;
  return Array.isArray(resultData.annotations);
};

// Parse resultData COCO (hoặc format cũ tương thích) về format thống nhất cho UI annotate.
export const parseCocoResultData = (resultData, options = {}) => {
  if (!resultData || typeof resultData !== "object") return null;

  const externalLabelById = options.externalLabelById || new Map();
  const categoryById = buildCategoryLookup(resultData, externalLabelById);
  const type = String(resultData.type || "").toLowerCase();
  const isCoco = String(resultData.format || "").toLowerCase() === "coco";

  if (type === "classification") {
    const parsedCompactClassification = parseCompactClassification(
      resultData,
      categoryById,
    );
    if ((parsedCompactClassification.selectedCategories || []).length > 0) {
      return parsedCompactClassification;
    }
    const parsedLegacyClassification = parseLegacyClassification(
      resultData,
      categoryById,
    );
    if (parsedLegacyClassification) return parsedLegacyClassification;
  }
  if (type === "bounding_box" && Array.isArray(resultData.annotations)) {
    return parseCompactBoundingBox(resultData, categoryById);
  }
  if (type === "polygon" && Array.isArray(resultData.annotations)) {
    return parseCompactPolygon(resultData, categoryById);
  }

  const knownCompactType = ["classification", "bounding_box", "polygon"].includes(
    type,
  );
  if (Array.isArray(resultData.annotations) && (isCoco || !knownCompactType)) {
    return parseCocoDatasetStyle(resultData, categoryById);
  }

  if (type === "bounding_box") {
    const parsed = parseLegacyBoundingBox(resultData, categoryById);
    if (parsed) return parsed;
  }
  if (type === "polygon") {
    const parsed = parseLegacyPolygon(resultData, categoryById);
    if (parsed) return parsed;
  }
  const parsedLegacyBBox = parseLegacyBoundingBox(resultData, categoryById);
  if (parsedLegacyBBox) return parsedLegacyBBox;

  const parsedLegacyPolygon = parseLegacyPolygon(resultData, categoryById);
  if (parsedLegacyPolygon) return parsedLegacyPolygon;

  const parsedLegacyClassification = parseLegacyClassification(
    resultData,
    categoryById,
  );
  if (parsedLegacyClassification) return parsedLegacyClassification;

  return null;
};
