import { apiClient } from "../../constant/common";

export const fetchAllErrorTypes = async () => {
  const response = await apiClient().get("/api/error-types");
  return response.data?.data || [];
};

export const createErrorType = async (payload) => {
  const response = await apiClient().post("/api/error-types", payload);
  return response.data?.data || null;
};

export const updateErrorType = async (id, payload) => {
  const response = await apiClient().put(`/api/error-types/${id}`, payload);
  return response.data?.data || null;
};

export const deleteErrorType = async (id) => {
  const response = await apiClient().delete(`/api/error-types/${id}`);
  return response.data?.data || null;
};

