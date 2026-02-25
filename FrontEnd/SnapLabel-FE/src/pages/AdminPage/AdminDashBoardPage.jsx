import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUsersRequest } from "../../feature/user/userSlice";

const StatCard = ({ label, value, accent }) => (
  <div className="rounded-2xl bg-white shadow-md border border-slate-100 p-4 flex items-center justify-between">
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
    </div>
    <span
      className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold ${accent}`}
    >
      %
    </span>
  </div>
);

const RoleBadge = ({ role }) => (
  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
    {role || "N/A"}
  </span>
);

const StatusBadge = ({ status }) => {
  const isActive = status === "ACTIVE";
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
        isActive
          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
          : "bg-rose-50 text-rose-700 border-rose-100"
      }`}
    >
      {isActive ? "Active" : "Disabled"}
    </span>
  );
};

function DashBoard() {
  const dispatch = useDispatch();
  const { users, loading, error } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(fetchUsersRequest({ size: 50, sortBy: "createdAt" }));
  }, [dispatch]);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "ACTIVE").length;
    const disabled = users.filter((u) => u.status === "DISABLED").length;
    const roles = users.reduce((acc, u) => {
      if (!u.roleName) return acc;
      acc[u.roleName] = (acc[u.roleName] || 0) + 1;
      return acc;
    }, {});
    return { total, active, disabled, roles };
  }, [users]);

  const recent = useMemo(
    () =>
      [...users]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 6),
    [users],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Tổng quan người dùng và vai trò trong hệ thống gán nhãn dữ liệu.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tổng user"
          value={stats.total}
          accent="bg-indigo-500"
        />
        <StatCard
          label="Đang hoạt động"
          value={stats.active}
          accent="bg-emerald-500"
        />
        <StatCard
          label="Đã vô hiệu"
          value={stats.disabled}
          accent="bg-rose-500"
        />
        <StatCard
          label="Số vai trò"
          value={Object.keys(stats.roles).length}
          accent="bg-amber-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-100 shadow-md">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="font-semibold text-slate-900">Người dùng mới</h2>
              <p className="text-xs text-slate-500">6 tài khoản tạo gần nhất</p>
            </div>
            {loading && (
              <span className="text-xs text-indigo-600">Đang tải...</span>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {recent.map((u) => (
              <div
                key={u.id}
                className="px-6 py-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {u.fullName || u.username}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <RoleBadge role={u.roleName} />
                  <StatusBadge status={u.status} />
                </div>
              </div>
            ))}
            {!recent.length && (
              <div className="px-6 py-8 text-center text-slate-500 text-sm">
                Chưa có dữ liệu người dùng.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 shadow-md">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Phân bố vai trò</h2>
            <p className="text-xs text-slate-500">Đếm số user theo role</p>
          </div>
          <div className="p-6 space-y-3">
            {Object.entries(stats.roles).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800">
                  {role}
                </span>
                <span className="text-sm font-semibold text-indigo-600">
                  {count}
                </span>
              </div>
            ))}
            {!Object.keys(stats.roles).length && (
              <p className="text-sm text-slate-500">Chưa có dữ liệu vai trò.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashBoard;
