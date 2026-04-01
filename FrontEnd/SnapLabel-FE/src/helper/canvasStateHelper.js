// Gọi setter nếu setter hợp lệ, hỗ trợ truyền value hoặc updater function.
export const applyOptionalSetter = (setter, nextOrUpdater) => {
  if (typeof setter === "function") {
    setter(nextOrUpdater);
  }
};

// Cập nhật một item trong danh sách canvas theo itemId.
export const updateCanvasItemById = (setDataItems, itemId, updater) => {
  if (itemId === null || itemId === undefined) return;

  applyOptionalSetter(setDataItems, (prevItems) => {
    const safeItems = Array.isArray(prevItems) ? prevItems : [];
    return safeItems.map((item) => {
      if (String(item?.id) !== String(itemId)) return item;
      if (typeof updater === "function") {
        return updater(item);
      }
      return { ...item, ...(updater || {}) };
    });
  });
};

// Dịch chuyển index item hiện tại theo delta và chặn trong khoảng hợp lệ.
export const shiftCanvasItemIndex = (
  setCurrentItemIndex,
  delta,
  totalItems = 0,
) => {
  applyOptionalSetter(setCurrentItemIndex, (prev) => {
    const prevIndex = Number.isFinite(Number(prev)) ? Number(prev) : 0;
    const maxIndex = Math.max(Number(totalItems || 0) - 1, 0);
    const nextIndex = prevIndex + Number(delta || 0);
    return Math.max(0, Math.min(maxIndex, nextIndex));
  });
};

// Nạp dữ liệu ban đầu cho state canvas của task (items, schema, index hiện tại).
export const hydrateCanvasState = ({
  taskId,
  setDataItems,
  setLabelSchema,
  setCurrentItemIndex,
  setHydratedTaskId,
  items = [],
  schemas = [],
  currentItemIndex = 0,
}) => {
  applyOptionalSetter(setDataItems, items);
  applyOptionalSetter(setLabelSchema, schemas);
  applyOptionalSetter(setCurrentItemIndex, currentItemIndex);
  applyOptionalSetter(setHydratedTaskId, taskId ?? null);
};
