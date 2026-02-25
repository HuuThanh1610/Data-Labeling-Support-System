import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchUsersRequest,
  fetchRolesRequest,
  updateUserStatusRequest,
  importUsersRequest,
} from "../../../feature/user/userSlice";
import PopupCreateUser from "./components/PopupCreateUser";
import PopupEditUser from "./components/PopupEditUser";

const StatusPill = ({ status }) => {
  const active = status === "ACTIVE";
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
        active
          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
          : "bg-rose-50 text-rose-700 border-rose-100"
      }`}
    >
      {active ? "Active" : "Disabled"}
    </span>
  );
};

function UserController() {
  const dispatch = useDispatch();
  const { users, roles, loading, error } = useSelector((state) => state.user);

  const [search, setSearch] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const importInputRef = useRef(null);

  // Fetch users và roles khi component mount
  useEffect(() => {
    dispatch(
      fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" }),
    );
    dispatch(fetchRolesRequest());
  }, [dispatch]);

  // Filter users theo search
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.fullName?.toLowerCase().includes(q) ||
        u.roleName?.toLowerCase().includes(q),
    );
  }, [users, search]);

  const openCreateModal = () => {
    setCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setCreateModalOpen(false);
    // Reload users sau khi tạo
    setTimeout(() => {
      dispatch(
        fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" }),
      );
    }, 500);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditingUser(null);
    // Reload users sau khi cập nhật
    setTimeout(() => {
      dispatch(
        fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" }),
      );
    }, 500);
  };

  const handleToggleStatus = (user) => {
    const nextStatus = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    dispatch(updateUserStatusRequest({ id: user.id, status: nextStatus }));
    setTimeout(() => {
      dispatch(
        fetchUsersRequest({ size: 50, sortBy: "createdAt", direction: "DESC" }),
      );
    }, 500);
  };

  const handleClickImport = () => {
    importInputRef.current?.click();
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    dispatch(importUsersRequest(file));
    // reset so the same file can be re-selected if needed
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Quản lý người dùng
          </h1>
          <p className="text-sm text-slate-500">
            Xem, lọc, tạo mới và bật/tắt tài khoản.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm username, email, role..."
            className="w-64 rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3">
        <input
          type="file"
          accept=".xlsx"
          ref={importInputRef}
          className="hidden"
          onChange={handleImportFile}
        />
        <button
          onClick={handleClickImport}
          className="rounded-xl px-4 py-2 font-semibold text-indigo-600 border border-indigo-200 bg-white hover:bg-indigo-50 shadow"
        >
          Nhập từ file Excel
        </button>
        <button
          onClick={openCreateModal}
          className="rounded-xl px-4 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow"
        >
          + Tạo tài khoản
        </button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 shadow-md overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Danh sách người dùng</h2>
          {loading && (
            <span className="text-xs text-indigo-600">Đang tải...</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Username</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Họ tên</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-left">Tạo lúc</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
                const active = u.status === "ACTIVE";
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {u.roleName || "N/A"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {u.username}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {u.fullName || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(u)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:text-amber-700 transition"
                      >
                        {active ? "Vô hiệu" : "Kích hoạt"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="px-6 py-8 text-center text-slate-500 text-sm">
              Không tìm thấy người dùng phù hợp.
            </div>
          )}
        </div>
      </div>

      {/* Popup tạo user */}
      <PopupCreateUser
        isOpen={createModalOpen}
        onClose={closeCreateModal}
        roles={roles}
      />

      {/* Popup cập nhật user */}
      <PopupEditUser
        isOpen={editModalOpen}
        onClose={closeEditModal}
        user={editingUser}
        roles={roles}
      />
    </div>
  );
}

export default UserController;
