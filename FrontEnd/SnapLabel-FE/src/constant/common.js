import axios from "axios";
import { deleteCookie, getCookie } from "../helper/cookie";

const rawBase = (
  import.meta.env.VITE_BASE_URL || "http://localhost:8080"
).replace(/\/$/, "");

const ensureApiContextPath = (url) => {
  const normalized = String(url || "").trim().replace(/\/+$/, "");
  if (!normalized) return "";
  if (/\/api$/i.test(normalized)) {
    return normalized;
  }
  return `${normalized}/api`;
};

export const apiOrigin = rawBase;
export const baseURL = ensureApiContextPath(apiOrigin);
let isHandlingAuthError = false;

const toWebSocketProtocol = (url) => {
  const value = String(url || "").trim();
  if (!value) return "";
  if (value.startsWith("ws://") || value.startsWith("wss://")) return value;
  if (value.startsWith("https://")) return `wss://${value.slice("https://".length)}`;
  if (value.startsWith("http://")) return `ws://${value.slice("http://".length)}`;
  return value;
};

const ensureWsPath = (url, wsPath = "/ws") => {
  const normalizedUrl = String(url || "").replace(/\/$/, "");
  const normalizedPath = `/${String(wsPath || "ws").replace(/^\/+/, "").replace(/\/+$/, "")}`;
  if (!normalizedUrl) return "";
  if (normalizedUrl.endsWith(normalizedPath)) return normalizedUrl;
  return `${normalizedUrl}${normalizedPath}`;
};

export const resolveWebSocketURL = (wsPath = "/ws") => {
  const explicitWsUrl = toWebSocketProtocol(import.meta.env.VITE_WS_URL);
  if (explicitWsUrl) {
    return ensureWsPath(explicitWsUrl, wsPath);
  }
  return ensureWsPath(toWebSocketProtocol(baseURL), wsPath);
};

const forceLogoutOnAuthError = () => {
  if (isHandlingAuthError) return;
  isHandlingAuthError = true;

  deleteCookie("token");
  deleteCookie("id");
  localStorage.clear();
  sessionStorage.clear();

  if (typeof window !== "undefined") {
    window.location.replace("/");
  }
};

export const apiClient = (includeAuth = true) => {
  const config = {
    baseURL,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (includeAuth) {
    const token = getCookie("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  const client = axios.create(config);

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      if (includeAuth && (status === 401 || status === 403)) {
        forceLogoutOnAuthError();
      }
      return Promise.reject(error);
    },
  );

  return client;
};
