import axios from "axios";

export const baseURL = import.meta.env.VITE_BASE_URL + "/api";
export const apiClient = axios.create({
    baseURL: baseURL,
    headers: {
        "Content-Type": "application/json"
    }
});