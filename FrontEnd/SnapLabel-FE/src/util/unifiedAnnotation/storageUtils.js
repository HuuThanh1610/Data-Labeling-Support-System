import {
  buildTaskMetaSessionKey,
  buildTaskStartedAtStorageKey,
} from "../../constant/unifiedAnnotation/storageKeys";

export const loadFromStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors (quota/private mode).
  }
};

export const removeFromStorage = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore localStorage remove errors.
  }
};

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

export const loadTaskMetaFromSession = (taskId) => {
  try {
    const raw = sessionStorage.getItem(buildTaskMetaSessionKey(taskId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveTaskMetaToSession = (taskId, value) => {
  try {
    sessionStorage.setItem(buildTaskMetaSessionKey(taskId), JSON.stringify(value));
  } catch {
    // Ignore sessionStorage write errors.
  }
};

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

export const saveTaskStartedAt = (taskId, value) => {
  try {
    localStorage.setItem(buildTaskStartedAtStorageKey(taskId), String(value));
  } catch {
    // Ignore localStorage write errors.
  }
};

export const clearTaskStartedAt = (taskId) => {
  removeFromStorage(buildTaskStartedAtStorageKey(taskId));
};
