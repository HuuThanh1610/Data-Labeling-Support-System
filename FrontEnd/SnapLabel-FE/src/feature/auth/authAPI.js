import axios from "axios";
import { apiClient } from "../../constant/common";

export async function loginAPI(gmail, password) {
  try {
    const response = await apiClient.post("/Auth/login", { gmail, password });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
}

export async function logoutAPI(token) {
  try {
    const response = await apiClient.post(
      "/Auth/logout",
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
}
