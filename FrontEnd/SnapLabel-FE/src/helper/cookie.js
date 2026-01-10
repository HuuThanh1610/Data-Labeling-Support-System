export function setCookie(name, value, days = 7) {
  try {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    // Secure & SameSite; note: client-side cookie cannot be HttpOnly
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
      value
    )}; expires=${expires}; path=/; Secure; SameSite=Strict`;
  } catch (e) {}
}

export function getCookie(name) {
  try {
    const match = document.cookie.match(
      new RegExp("(?:^|; )" + encodeURIComponent(name) + "=([^;]*)")
    );
    return match ? decodeURIComponent(match[1]) : null;
  } catch (e) {
    return null;
  }
}

export function deleteCookie(name) {
  try {
    document.cookie = `${encodeURIComponent(
      name
    )}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`;
  } catch (e) {}
}
