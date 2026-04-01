// Tat ca key duoc tach theo taskId de khong bi de du lieu giua nhieu task.
export const buildTaskMetaSessionKey = (taskId) =>
  `snaplabel_task_meta_${taskId}`;

// Moc thoi gian bat dau task, dung de tinh timeSpentSeconds khi submit.
export const buildTaskStartedAtStorageKey = (taskId) =>
  `snaplabel_task_started_at_${taskId}`;

// Cac key snapshot tam trong qua trinh gan nhan truoc khi submit cuoi cung.
export const buildTaskStorageKeys = (taskId) => ({
  boxes: `snaplabel_boxes_${taskId}`,
  polygons: `snaplabel_polygons_${taskId}`,
  annotations: `snaplabel_annotations_${taskId}`,
  labeledItems: `snaplabel_labeled_items_${taskId}`,
});

// Snapshot progress nhe de hien thi UI va khoi phuc sau khi refresh.
export const buildTaskProgressStorageKey = (taskId) =>
  `snaplabel_progress_${taskId}`;
