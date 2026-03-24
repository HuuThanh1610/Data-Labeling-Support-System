import { apiClient } from "../../constant/common";

export const fetchAllErrorTypes = async () => {
  const response = await apiClient().get("/error-types");
  return response.data?.data || [];
};

export const createErrorType = async (payload) => {
  const response = await apiClient().post("/error-types", payload);
  return response.data?.data || null;
};

export const updateErrorType = async (id, payload) => {
  const response = await apiClient().put(`/error-types/${id}`, payload);
  return response.data?.data || null;
};

export const deleteErrorType = async (id) => {
  const response = await apiClient().delete(`/error-types/${id}`);
  return response.data?.data || null;
};

