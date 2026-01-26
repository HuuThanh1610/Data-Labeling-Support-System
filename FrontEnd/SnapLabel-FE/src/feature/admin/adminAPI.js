import { apiClient } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

const authHeaders = () => {
  const token = getCookie("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export async function fetchUsers({
  page = 0,
  size = 10,
  sortBy = "createdAt",
  direction = "ASC",
} = {}) {
  const response = await apiClient.get("/admin/users", {
    params: { page, size, sortBy, direction },
    headers: authHeaders(),
  });
  // API shape documented in ADMIN_USER_CRUD_API.md
  return response.data?.data;
}

export async function fetchRoles() {
  const response = await apiClient.get("/admin/roles", {
    headers: authHeaders(),
  });
  return response.data?.data;
}

export async function updateUserStatus(id, status) {
  const response = await apiClient.patch(
    `/admin/users/${id}/status`,
    {},
    {
      params: { status },
      headers: authHeaders(),
    }
  );
  return response.data?.data;
}

export async function createUser(payload) {
  const response = await apiClient.post("/admin/users", payload, {
    headers: authHeaders(),
  });
  return response.data?.data;
}

export async function updateUser(id, payload) {
  const response = await apiClient.put(`/admin/users/${id}`, payload, {
    headers: authHeaders(),
  });
  return response.data?.data;
}
