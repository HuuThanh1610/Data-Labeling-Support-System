export const buildTaskMetaSessionKey = (taskId) =>
  `snaplabel_task_meta_${taskId}`;

export const buildTaskStartedAtStorageKey = (taskId) =>
  `snaplabel_task_started_at_${taskId}`;

export const buildTaskStorageKeys = (taskId) => ({
  boxes: `snaplabel_boxes_${taskId}`,
  polygons: `snaplabel_polygons_${taskId}`,
  annotations: `snaplabel_annotations_${taskId}`,
  labeledItems: `snaplabel_labeled_items_${taskId}`,
});

export const buildTaskProgressStorageKey = (taskId) =>
  `snaplabel_progress_${taskId}`;
