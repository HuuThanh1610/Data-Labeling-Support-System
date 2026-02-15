// Format Date object thành chuỗi datetime-local (YYYY-MM-DDTHH:mm:ss)
// Trả về null nếu date không hợp lệ
export const formatLocalDateTime = (date) => {
  if (!date) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
};

// Normalize input datetime value từ input[type="datetime-local"]
// Trả về chuỗi datetime đã chuẩn hóa hoặc null
export const normalizeInputDateTime = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return formatLocalDateTime(d);
};
