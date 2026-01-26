import axios from "axios";
import { getCookie } from "../helper/cookie";

const rawBase = (
  import.meta.env.VITE_BASE_URL || "http://localhost:8080"
).replace(/\/$/, "");
export const baseURL = `${rawBase}/api`;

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

  return axios.create(config);
};
