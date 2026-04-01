import { parseCocoResultData } from "../../helper/cocoAnnotationHelper";
import {
  isBoundingBoxResultData,
  isPolygonResultData,
} from "./annotationResultUtils";

/*
Flow hydrate:
1) Chuan hoa du lieu dau vao ve cung 1 dang item (buildUnifiedItems).
2) Chuan hoa schema + labels de UI canvas/sidebar dung chung (buildSchemasWithLabels).
3) Parse resultData tu API thanh item metadata + mang hinh hoc (hydrateReadOnlyData).
4) Tron snapshot local de khoi phuc ban dang dang do (hydrateEditableItems).
*/

// Loc annotation theo dung dataset hien tai trong mode read-only.
export const scopeMyAnnotationsByDataset = ({
  readOnly,
  resolvedDatasetId,
  fileItems,
  myAnnotations,
}) => {
  const datasetItemIdSet = new Set((fileItems || []).map((file) => String(file.id)));
  return readOnly && resolvedDatasetId
    ? myAnnotations.filter((annot) =>
        datasetItemIdSet.has(String(annot.dataItemId)),
      )
    : myAnnotations;
};

// Chuan hoa moi nguon du lieu (readOnly/rework/editable) ve cung 1 item shape.
export const buildUnifiedItems = ({
  readOnly,
  scopedMyAnnotations,
  fileItems,
  isReworkMode = false,
  reworkAnnotations = [],
}) => {
  const resolveAnnotationId = (annot) => annot?.id ?? annot?.annotationId ?? null;

  if (readOnly) {
    // Read-only: item den tu annotation da nop.
    return scopedMyAnnotations.map((annot) => ({
      id: annot.dataItemId,
      imageUrl: annot.dataItemFileUrl,
      filename: annot.dataItemFileName || `file-${annot.dataItemId}`,
      status: "pending",
      annotationType: "",
      selectedLabels: [],
      existingAnnotationId: resolveAnnotationId(annot),
    }));
  }

  if (isReworkMode) {
    // Rework: item den tu annotation bi reject can lam lai.
    return (reworkAnnotations || []).map((annot) => ({
      id: annot.dataItemId,
      imageUrl: annot.dataItemFileUrl,
      filename: annot.dataItemFileName || `file-${annot.dataItemId}`,
      status: "pending",
      annotationType: "",
      selectedLabels: [],
      existingAnnotationId: resolveAnnotationId(annot),
    }));
  }

  // Editable binh thuong: item den tu danh sach file cua dataset.
  return fileItems.map((file) => ({
    id: file.id,
    imageUrl: file.fileUrl,
    filename: file.fileName || `file-${file.id}`,
    status: "pending",
    annotationType: "",
    selectedLabels: [],
    existingAnnotationId: file.existingAnnotationId ?? null,
  }));
};

// Chuan hoa schema + labels tu projectDetail de sidebar/canvas su dung.
export const buildSchemasWithLabels = (projectDetail) =>
  (projectDetail.schemas || []).map((schema) => ({
    id: schema.id,
    name: schema.schemaName,
    type: schema.annotationType?.toLowerCase() || "",
    labels: (projectDetail.labelsMap?.[schema.id] || []).map((l) => ({
      id: l.id,
      name: l.labelName,
      color: "#6366f1",
    })),
  }));

// Helper: chuyen payload classification cu ve selectedLabels dang UI dang dung.
// Chuyen du lieu classification cu ve selectedLabels [{schemaId, labelId}].
const hydrateClassificationLabels = (resultData, allLabels) => {
  if (Array.isArray(resultData.labels)) {
    return resultData.labels
      .map((label) => {
        const found = allLabels.find(
          (item) =>
            item.id === label.labelId || item.name === label.labelName,
        );
        return found
          ? { schemaId: found.schemaId, labelId: found.id }
          : null;
      })
      .filter(Boolean);
  }

  if (resultData.label) {
    const found = allLabels.find((item) => item.name === resultData.label);
    if (found) {
      return [{ schemaId: found.schemaId, labelId: found.id }];
    }
  }

  return [];
};

// Hydrate data api -> state hien thi cho read-only/rework (items + boxes + polygons).
export const hydrateReadOnlyData = ({ items, apiAnnotations, schemasWithLabels }) => {
  const allLabels = schemasWithLabels.flatMap((schema) =>
    schema.labels.map((label) => ({ ...label, schemaId: schema.id })),
  );
  const externalLabelById = new Map(
    allLabels.map((label) => [
      String(label.id),
      {
        id: label.id,
        name: label.name,
        color: label.color,
      },
    ]),
  );

  // Map category parse duoc -> selectedLabels theo schema trong project.
  const resolveToSelectedLabel = (category) => {
    const found = allLabels.find(
      (label) =>
        String(label.id) === String(category?.id) ||
        String(label.name).toLowerCase() ===
          String(category?.name || "").toLowerCase(),
    );
    if (!found) return null;
    return {
      schemaId: found.schemaId,
      labelId: found.id,
    };
  };

  // Buoc A: suy ra annotationType + selectedLabels cho tung item.
  const hydratedItems = items.map((item) => {
    const annot = apiAnnotations.find((entry) => entry.dataItemId === item.id);
    if (!annot) return item;

    const resultData = annot.resultData || {};
    const parsedCoco = parseCocoResultData(resultData, { externalLabelById });
    if (parsedCoco) {
      // Duong parse chinh: COCO/compact format.
      if (parsedCoco.annotationType === "classification") {
        return {
          ...item,
          annotationType: "classification",
          selectedLabels: (parsedCoco.selectedCategories || [])
            .map(resolveToSelectedLabel)
            .filter(Boolean),
        };
      }
      return {
        ...item,
        annotationType: parsedCoco.annotationType,
        selectedLabels: [],
      };
    }

    // Fallback format cu neu parse COCO khong ra.
    const type = resultData.type;
    const isBoundingData = isBoundingBoxResultData(resultData);
    const isPolygonData = isPolygonResultData(resultData);

    if (isPolygonData) {
      return {
        ...item,
        annotationType: "polygon",
        selectedLabels: [],
      };
    }

    if (isBoundingData) {
      return {
        ...item,
        annotationType: "bounding_box",
        selectedLabels: [],
      };
    }

    if (
      type === "classification" ||
      Array.isArray(resultData.labels) ||
      (resultData.label && !isBoundingData)
    ) {
      return {
        ...item,
        annotationType: "classification",
        selectedLabels: hydrateClassificationLabels(resultData, allLabels),
      };
    }

    return item;
  });

  const hydratedBoxes = [];
  const hydratedPolygons = [];

  // Buoc B: tach mang geometry (boxes/polygons) de canvas render truc tiep.
  apiAnnotations.forEach((annot) => {
    const item = items.find((entry) => entry.id === annot.dataItemId);
    if (!item) return;

    const resultData = annot.resultData || {};
    const parsedCoco = parseCocoResultData(resultData, { externalLabelById });

    if (parsedCoco?.annotationType === "polygon") {
      // Polygon theo COCO.
      parsedCoco.polygons.forEach((polygon, index) => {
        const found = allLabels.find(
          (label) =>
            String(label.id) === String(polygon.labelId) ||
            String(label.name).toLowerCase() ===
              String(polygon.label || "").toLowerCase(),
        );
        hydratedPolygons.push({
          id: `api-poly-${annot.id}-${index}`,
          itemId: item.id,
          points: polygon.points || [],
          labelId: found?.id ?? polygon.labelId ?? null,
          name:
            found?.name ||
            polygon.name ||
            polygon.label ||
            `Polygon ${index + 1}`,
          color: polygon.color || found?.color || "#10b981",
        });
      });
      return;
    }

    if (parsedCoco?.annotationType === "bounding_box") {
      // Bounding box theo COCO.
      parsedCoco.boundingBoxes.forEach((box, index) => {
        const found = allLabels.find(
          (label) =>
            String(label.id) === String(box.labelId) ||
            String(label.name).toLowerCase() ===
              String(box.label || "").toLowerCase(),
        );
        hydratedBoxes.push({
          id: `api-${annot.id}-${index}`,
          itemId: item.id,
          x: box.x ?? 0,
          y: box.y ?? 0,
          width: box.width ?? 0,
          height: box.height ?? 0,
          labelId: found?.id ?? box.labelId ?? null,
          name:
            found?.name ||
            box.name ||
            box.label ||
            `Box ${index + 1}`,
          color: box.color || found?.color || "#ef4444",
        });
      });
      return;
    }

    if (isPolygonResultData(resultData)) {
      // Fallback polygon format cu.
      const polygonSource = Array.isArray(resultData.polygons)
        ? resultData.polygons
        : [resultData];

      polygonSource.forEach((polygon, index) => {
        const points = (Array.isArray(polygon.points) ? polygon.points : [])
          .map((point) => {
            if (Array.isArray(point) && point.length >= 2) {
              return {
                x: Number(point[0] ?? 0),
                y: Number(point[1] ?? 0),
              };
            }
            if (point && typeof point === "object") {
              return {
                x: Number(point.x ?? 0),
                y: Number(point.y ?? 0),
              };
            }
            return null;
          })
          .filter(Boolean);

        if (points.length < 3) return;

        const found = allLabels.find(
          (label) =>
            label.id === polygon.labelId || label.name === polygon.label,
        );
        hydratedPolygons.push({
          id: `api-poly-${annot.id}-${index}`,
          itemId: item.id,
          points,
          labelId: found?.id ?? polygon.labelId ?? null,
          name: found?.name || polygon.label || `Polygon ${index + 1}`,
          color: polygon.color || found?.color || "#10b981",
        });
      });
      return;
    }

    if (!isBoundingBoxResultData(resultData)) return;

    // Fallback box format cu.
    const mapBox = (box, index) => {
      const found = allLabels.find(
        (label) => label.id === box.labelId || label.name === box.label,
      );
      return {
        id: `api-${annot.id}-${index}`,
        itemId: item.id,
        x: box.x ?? 0,
        y: box.y ?? 0,
        width: box.width ?? 0,
        height: box.height ?? 0,
        labelId: found?.id,
        name: found?.name || box.label || `Box ${index + 1}`,
        color: box.color || found?.color || "#ef4444",
      };
    };

    if (Array.isArray(resultData.boxes)) {
      resultData.boxes.forEach((box, index) => hydratedBoxes.push(mapBox(box, index)));
    } else {
      hydratedBoxes.push(mapBox(resultData, 0));
    }
  });

  return {
    hydratedItems,
    hydratedBoxes,
    hydratedPolygons,
  };
};

// Rule merge trong mode editable:
// - Giu identity item theo danh sach API.
// - Uu tien snapshot local (annotationType/selectedLabels) de khoi phuc dang lam do.
// Mode editable: merge item goc voi local snapshot da save truoc do.
export const hydrateEditableItems = ({
  items,
  savedBoxes,
  savedPolygons,
  savedLabeledItems,
}) =>
  items.map((item) => {
    const saved = savedLabeledItems.find((entry) => entry.id === item.id);
    const hasSavedBoxes = savedBoxes.some((box) => box.itemId === item.id);
    const hasSavedPolygons = savedPolygons.some(
      (polygon) => polygon.itemId === item.id,
    );
    return {
      ...item,
      // Uu tien type da save; neu chua co thi suy luan tu shape hien co.
      annotationType:
        saved?.annotationType ||
        (hasSavedPolygons ? "polygon" : hasSavedBoxes ? "bounding_box" : ""),
      selectedLabels: saved?.selectedLabels || [],
    };
  });
