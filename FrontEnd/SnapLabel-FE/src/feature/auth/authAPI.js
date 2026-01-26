import { apiClient } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

export async function loginAPI(username, password) {
  try {
    const response = await apiClient(false).post("/auth/login", {
      username,
      password,
    });
    // BE returns { accessToken, user }
    return { token: response.data.accessToken, user: response.data.user };
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
}
