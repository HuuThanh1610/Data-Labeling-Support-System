export function setCookie(name, value, days = 7) {
  try {
    if (days === 0) {
      // Session cookie (xóa khi đóng browser)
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

export function deleteCookie(name) {
  try {
    document.cookie = `${encodeURIComponent(
      name,
    )}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  } catch (e) {}
}
