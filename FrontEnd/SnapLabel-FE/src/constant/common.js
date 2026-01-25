import axios from "axios";

// Fallback to local BE if env is missing to avoid undefined/404 URLs
const envBase = import.meta.env.VITE_BASE_URL;
export const baseURL = `${envBase || "http://localhost:8080"}/api`;

export const apiClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});
