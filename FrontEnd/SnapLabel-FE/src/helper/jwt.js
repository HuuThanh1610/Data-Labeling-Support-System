// Lightweight JWT decoder to read payload on the client (no signature verification).
// We only need the `role` claim to handle client-side authorization.
export function decodeAccessToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const jsonPayload = atob(padded);
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function getRoleFromToken(token) {
  const payload = decodeAccessToken(token);
  if (!payload) return null;
  const directRole = payload.role || payload.authority || payload.roles?.[0];
  return directRole || null;
}
