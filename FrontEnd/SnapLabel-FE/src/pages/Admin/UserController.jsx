import React, { useEffect, useMemo, useState } from "react";
import {
  createUser,
  fetchRoles,
  fetchUsers,
  updateUserStatus,
} from "../../feature/admin/adminAPI";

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
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState(null);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [form, setForm] = useState({
    username: "",
    email: "",
    fullName: "",
    password: "",
    roleId: null,
  });

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await fetchUsers({ size: 50, sortBy: "createdAt", direction: "DESC" });
      setUsers(res?.content || []);
    } catch (e) {
      setError(e?.message || "Không thể tải danh sách người dùng");
    } finally {
      setLoading(false);
    }
  };

  const loadRoles = async () => {
    setRolesError(null);
    try {
      setRolesLoading(true);
      const res = await fetchRoles();
      setRoles(res || []);
      if ((res || []).length && !form.roleId) {
        setForm((p) => ({ ...p, roleId: res[0].id }));
      }
    } catch (e) {
      setRolesError(e?.message || "KhÃ´ng thá»ƒ táº£i danh sÃ¡ch role");
    } finally {
      setRolesLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    loadRoles();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.fullName?.toLowerCase().includes(q) ||
        u.roleName?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleToggleStatus = async (user) => {
    const nextStatus = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    await updateUserStatus(user.id, nextStatus);
    loadUsers();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError(null);
    try {
      setCreating(true);
      await createUser(form);
      setForm({
        username: "",
        email: "",
        fullName: "",
        password: "",
        roleId: roles[0]?.id ?? null,
      });
      loadUsers();
    } catch (err) {
      setCreateError(err?.message || "Tạo user thất bại");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Quản lý người dùng</h1>
          <p className="text-sm text-slate-500">
            Xem, lọc, tạo mới và kích hoạt / vô hiệu hóa tài khoản.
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

      {/* Quick create form */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-slate-900">Tạo tài khoản mới</h2>
            <p className="text-xs text-slate-500">
              Admin tạo tài khoản cho annotator / reviewer / manager.
            </p>
          </div>
          {creating && <span className="text-xs text-indigo-600">Đang tạo...</span>}
        </div>
        <form className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" onSubmit={handleCreate}>
          <input
            required
            value={form.username}
            onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
            placeholder="Username"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="Email"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <input
            required
            value={form.fullName}
            onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
            placeholder="Họ tên"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <input
            required
            type="password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="Mật khẩu tạm"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <select
            required
            value={form.roleId ?? ""}
            onChange={(e) =>
              setForm((p) => ({ ...p, roleId: e.target.value ? Number(e.target.value) : null }))
            }
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-50"
            disabled={rolesLoading || !roles.length}
          >
            <option value="" disabled>
              {rolesLoading ? "Äang táº£i role..." : "Chá»n role"}
            </option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={creating}
            className={`rounded-xl px-4 py-2 font-semibold text-white transition ${
              creating ? "bg-indigo-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            Tạo tài khoản
          </button>
        </form>
        {createError && (
          <div className="mt-3 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
            {createError}
          </div>
        )}
        {rolesError && (
          <div className="mt-3 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
            {rolesError}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-md overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Danh sách người dùng</h2>
          {loading && <span className="text-xs text-indigo-600">Đang tải...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Username</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Họ tên</th>
                <th className="px-4 py-3 text-left">Is Active</th>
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
                    <td className="px-4 py-3 font-medium text-slate-900">{u.username}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-700">{u.fullName || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={u.status} />
                      <span className="ml-2 text-xs text-slate-500 align-middle">
                        {active ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.createdAt ? new Date(u.createdAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                      >
                        {active ? "Disable" : "Enable"}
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
    </div>
  );
}

export default UserController;
