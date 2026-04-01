export const BOX_COLORS = [
  "#FF5722",
  "#2196F3",
  "#4CAF50",
  "#FF9800",
  "#9C27B0",
  "#00BCD4",
  "#E91E63",
  "#3F51B5",
  "#009688",
  "#FFC107",
  "#F44336",
  "#673AB7",
  "#FF6B35",
  "#4ECDC4",
  "#45B7D1",
  "#8E44AD",
];

// Đổi mã màu hex (#RRGGBB) sang rgba để dùng fill có độ trong suốt.
export function hexToRgba(hex, alpha = 0.2) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Tìm label trong toàn bộ schema theo labelId.
export function findLabelById(labelId, labelSchema) {
  if (!labelId || !Array.isArray(labelSchema)) return null;
  for (const schema of labelSchema) {
    if (Array.isArray(schema.labels)) {
      const label = schema.labels.find((l) => l.id === labelId);
      if (label) return label;
    }
  }
  return null;
}

// Xác định màu hiển thị cho box theo thứ tự ưu tiên:
// 1) màu user chọn trên box, 2) màu của label trong schema, 3) fallback theo hash id.
export function getBoxColor(box, labelSchema) {
  // Ưu tiên màu tùy chỉnh (do user chọn trực tiếp trên box).
  if (box.color) return box.color;
  if (box.labelId) {
    const label = findLabelById(box.labelId, labelSchema);
    if (label?.color) return label.color;
  }
  let hash = 0;
  const id = String(box.id);
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash = hash & hash;
  }
  return BOX_COLORS[Math.abs(hash) % BOX_COLORS.length];
}
