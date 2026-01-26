import { apiClient } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

export async function loginAPI(username, password) {
  try {
    const response = await apiClient.post("/auth/login", { username, password });
    // BE returns { accessToken, user }
    return { token: response.data.accessToken, user: response.data.user };
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
}

export async function logoutAPI(token) {
  try {
    const response = await apiClient.post(
      "/auth/logout",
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

// Fetch current user profile (contains authorities/roles)
export async function fetchProfile() {
  const token = getCookie("token");
  const response = await apiClient.get("/user/profile", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return response.data;
}
