import {
  buildTaskMetaSessionKey,
  buildTaskStartedAtStorageKey,
} from "../../constant/unifiedAnnotation/storageKeys";

// Đọc JSON từ localStorage theo key, lỗi thì trả về fallback.
export const loadFromStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

// Ghi dữ liệu vào localStorage dưới dạng JSON string.
export const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua lỗi ghi localStorage (thường do quota hoặc private mode).
  }
};

// Xóa một key khỏi localStorage.
export const removeFromStorage = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Bỏ qua lỗi xóa key localStorage.
  }
};

// Nếu dữ liệu rỗng thì xóa key, ngược lại thì lưu dữ liệu vào localStorage.
export const saveOrRemoveFromStorage = (
  key,
  value,
  isEmpty = (data) => !data || data.length === 0,
) => {
  if (isEmpty(value)) {
    removeFromStorage(key);
    return;
  }
  saveToStorage(key, value);
};

// Xóa toàn bộ dữ liệu annotation tạm của một task trong localStorage.
export const clearTaskAnnotationStorage = (storageKeys, progressStorageKey) => {
  if (!storageKeys) return;
  removeFromStorage(storageKeys.boxes);
  removeFromStorage(storageKeys.polygons);
  removeFromStorage(storageKeys.annotations);
  removeFromStorage(storageKeys.labeledItems);
  if (progressStorageKey) {
    removeFromStorage(progressStorageKey);
  }
};

// Đọc metadata của task từ sessionStorage để khôi phục context khi reload trang.
export const loadTaskMetaFromSession = (taskId) => {
  try {
    const raw = sessionStorage.getItem(buildTaskMetaSessionKey(taskId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Lưu metadata của task vào sessionStorage.
export const saveTaskMetaToSession = (taskId, value) => {
  try {
    sessionStorage.setItem(buildTaskMetaSessionKey(taskId), JSON.stringify(value));
  } catch {
    // Bỏ qua lỗi ghi sessionStorage.
  }
};

// Đọc timestamp bắt đầu task từ localStorage và kiểm tra tính hợp lệ.
export const loadTaskStartedAt = (taskId) => {
  try {
    const raw = localStorage.getItem(buildTaskStartedAtStorageKey(taskId));
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
};

// Lưu timestamp bắt đầu task để tính thời gian annotate.
export const saveTaskStartedAt = (taskId, value) => {
  try {
    localStorage.setItem(buildTaskStartedAtStorageKey(taskId), String(value));
  } catch {
    // Bỏ qua lỗi ghi localStorage cho timestamp bắt đầu task.
  }
};

// Xóa timestamp bắt đầu task đã lưu trước đó.
export const clearTaskStartedAt = (taskId) => {
  removeFromStorage(buildTaskStartedAtStorageKey(taskId));
};
