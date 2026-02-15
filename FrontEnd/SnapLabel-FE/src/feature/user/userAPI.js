import { apiClient } from "../../constant/common";

export const fetchUsers = async ({
  page = 0,
  size = 10,
  sortBy = "createdAt",
  direction = "ASC",
} = {}) => {
  const response = await apiClient().get("/admin/users", {
    params: { page, size, sortBy, direction },
  });
  return response.data?.data;
};

export const fetchRoles = async () => {
  const response = await apiClient().get("/admin/roles");
  return response.data?.data;
};

export const updateUserStatus = async (id, status) => {
  const response = await apiClient().patch(
    `/admin/users/${id}/status`,
    {},
    {
      params: { status },
    },
  );
  return response.data?.data;
};

export const createUser = async (payload) => {
  const response = await apiClient().post("/admin/users", payload);
  return response.data?.data;
};

export const updateUser = async (id, payload) => {
  const response = await apiClient().put(`/admin/users/${id}`, payload);
  return response.data?.data;
};

export const importUsers = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient().post("/admin/users/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data?.data;
};
