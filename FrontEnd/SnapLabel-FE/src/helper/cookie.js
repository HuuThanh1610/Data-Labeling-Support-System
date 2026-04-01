// Tạo/cập nhật cookie với số ngày hết hạn tùy chọn.
// Nếu days = 0 thì tạo cookie theo phiên (tự mất khi đóng trình duyệt).
export function setCookie(name, value, days = 7) {
  try {
    if (days === 0) {
      // Cookie theo phiên (xóa khi đóng trình duyệt).
      document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
        value,
      )}; path=/; Secure; SameSite=Strict`;
    } else {
      const expires = new Date(Date.now() + days * 864e5).toUTCString();
      document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
        value,
      )}; expires=${expires}; path=/; Secure; SameSite=Strict`;
    }
  } catch (e) {}
}

// Đọc giá trị cookie theo tên; không có thì trả chuỗi rỗng.
export function getCookie(name) {
  try {
    return document.cookie.split("; ").reduce((r, v) => {
      const parts = v.split("=");
      return parts[0] === name ? decodeURIComponent(parts[1]) : r;
    }, "");
  } catch (e) {
    return "";
  }
}

// Xóa cookie theo tên bằng cách đặt thời điểm hết hạn về quá khứ.
export function deleteCookie(name) {
  try {
    document.cookie = `${encodeURIComponent(
      name,
    )}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  } catch (e) {}
}
