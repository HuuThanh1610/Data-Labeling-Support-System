import axios from "axios";
import { deleteCookie, getCookie } from "../helper/cookie";

const rawBase = (
  import.meta.env.VITE_BASE_URL || "http://localhost:8080"
).replace(/\/$/, "");
export const apiOrigin = rawBase;
export const baseURL = `${apiOrigin}/api`;
let isHandlingAuthError = false;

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
