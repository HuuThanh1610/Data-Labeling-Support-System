import axios from "axios";

// FE needs to hit BE at context-path "/api" plus controller prefix "/api" => "/api/api"
// Normalize env so adding "/api" once more always points to the right place.
const rawBase = (import.meta.env.VITE_BASE_URL || "http://localhost:8080").replace(/\/$/, "");
export const baseURL = rawBase.endsWith("/api") ? `${rawBase}/api` : `${rawBase}/api/api`;

export const apiClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});
