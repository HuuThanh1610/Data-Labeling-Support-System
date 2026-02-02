<<<<<<< Updated upstream
import React, { useEffect, useMemo, useState } from "react";
=======
﻿import React, { useEffect, useMemo, useState } from "react";
>>>>>>> Stashed changes
import { apiClient } from "../../constant/common";
import { toast } from "react-toastify";

const STATUS_COLORS = {
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ARCHIVED: "bg-slate-100 text-slate-700 border-slate-200",
};

const StatusBadge = ({ value }) => {
<<<<<<< Updated upstream
  const style = STATUS_COLORS[value] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${style}`}>
=======
  if (!value) return <span className="text-slate-500">-</span>;
  const color = STATUS_COLORS[value] || "bg-slate-100 text-slate-700";
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold border ${color}`}>
>>>>>>> Stashed changes
      {value}
    </span>
  );
};

<<<<<<< Updated upstream
const SummaryCard = ({ label, value, tone = "slate" }) => {
  const palette = {
    emerald: "from-emerald-500/10 via-emerald-500/5 to-transparent text-emerald-700",
    amber: "from-amber-500/10 via-amber-500/5 to-transparent text-amber-700",
    slate: "from-slate-500/10 via-slate-500/5 to-transparent text-slate-800",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className={`mb-2 h-1 w-full rounded-full bg-gradient-to-r ${palette}`} />
      <p className="text-xs uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
=======
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return date.toLocaleDateString("vi-VN");
>>>>>>> Stashed changes
};

function ManagerProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
<<<<<<< Updated upstream
  const [statusFilter, setStatusFilter] = useState("ALL");
=======
  const [statusFilter, setStatusFilter] = useState("All");
>>>>>>> Stashed changes
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      try {
        const client = apiClient(true);
        const res = await client.get("/projects");
        setProjects(res.data || []);
      } catch (e) {
<<<<<<< Updated upstream
        toast.error("Không tải được danh sách dự án");
=======
        toast.error("Khong tai duoc danh sach du an");
>>>>>>> Stashed changes
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const filtered = useMemo(() => {
<<<<<<< Updated upstream
    return projects.filter((p) => {
      const statusOk = statusFilter === "ALL" || p.status === statusFilter;
      const keyword = search.trim().toLowerCase();
      const searchOk =
        keyword.length === 0 ||
        p.name?.toLowerCase().includes(keyword) ||
        p.description?.toLowerCase().includes(keyword);
      return statusOk && searchOk;
    });
  }, [projects, search, statusFilter]);

  const counts = useMemo(() => {
    const active = projects.filter((p) => p.status === "ACTIVE").length;
    const draft = projects.filter((p) => p.status === "DRAFT").length;
    const archived = projects.filter((p) => p.status === "ARCHIVED").length;
    return { active, draft, archived, total: projects.length };
  }, [projects]);

  const formatDate = (value) => {
    if (!value) return "—";
    try {
      return new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return value;
    }
  };
=======
    const term = search.trim().toLowerCase();
    return projects.filter((p) => {
      const statusOk = statusFilter === "All" || p.status === statusFilter;
      const text = `${p.name || ""} ${p.description || ""} ${p.managerName || ""}`.toLowerCase();
      const searchOk = term === "" || text.includes(term);
      return statusOk && searchOk;
    });
  }, [projects, statusFilter, search]);
>>>>>>> Stashed changes

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Projects</p>
<<<<<<< Updated upstream
          <h1 className="text-3xl font-semibold text-slate-900">Quản lý dự án</h1>
          <p className="text-sm text-slate-600">
            Danh sách dự án của Manager, lọc theo trạng thái và tìm kiếm theo tên/mô tả.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => (window.location.href = "/manager/projects/new")}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700"
          >
            Tạo dự án
=======
          <h1 className="text-3xl font-semibold text-slate-900">Quan ly du an / batch</h1>
          <p className="text-sm text-slate-600">Loc theo trang thai va tim kiem theo ten/mo ta.</p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            Tao batch
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            Import CSV
>>>>>>> Stashed changes
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Tổng dự án" value={counts.total} />
        <SummaryCard label="Đang hoạt động" value={counts.active} tone="emerald" />
        <SummaryCard label="Bản nháp" value={counts.draft} tone="amber" />
        <SummaryCard label="Đã lưu trữ" value={counts.archived} />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Trạng thái</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
<<<<<<< Updated upstream
            {["ALL", "DRAFT", "ACTIVE", "ARCHIVED"].map((v) => (
              <option key={v} value={v}>
                {v === "ALL" ? "Tất cả" : v}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-[220px] flex flex-1 items-center gap-2">
          <span className="text-sm text-slate-600">Tìm kiếm</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tên hoặc mô tả dự án..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-300 focus:outline-none"
=======
            {["All", "DRAFT", "ACTIVE", "ARCHIVED"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Tim kiem</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ten / mo ta / manager..."
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm w-56"
>>>>>>> Stashed changes
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Danh sach du an</h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {filtered.length} du an
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
<<<<<<< Updated upstream
                <th className="px-4 py-3 text-left">Tên</th>
                <th className="px-4 py-3 text-left">Mô tả</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-left">Ngày tạo</th>
                <th className="px-4 py-3 text-left">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && filtered.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-center text-sm text-slate-500" colSpan={5}>
                    Không có dự án nào phù hợp.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="px-4 py-6 text-center text-sm text-slate-500" colSpan={5}>
                    Đang tải danh sách...
=======
                <th className="px-4 py-3 text-left">Ten</th>
                <th className="px-4 py-3 text-left">Mo ta</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Manager</th>
                <th className="px-4 py-3 text-left">Ngay tao</th>
                <th className="px-4 py-3 text-left">Bat dau</th>
                <th className="px-4 py-3 text-left">Ket thuc</th>
                <th className="px-4 py-3 text-left">Thao tac</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td className="px-4 py-3 text-slate-600" colSpan={8}>
                    Dang tai du lieu...
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td className="px-4 py-3 text-slate-600" colSpan={8}>
                    Khong co du an phu hop.
>>>>>>> Stashed changes
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3 text-slate-700">
<<<<<<< Updated upstream
                      {p.description ? p.description.slice(0, 120) : "—"}
                      {p.description && p.description.length > 120 ? "…" : ""}
=======
                      {p.description ? p.description.slice(0, 120) : "-"}
                      {p.description && p.description.length > 120 ? "..." : ""}
>>>>>>> Stashed changes
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={p.status} />
                    </td>
<<<<<<< Updated upstream
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3 space-x-2">
                      <button
                        onClick={() => toast.info("Trang chi tiết dự án sẽ được bổ sung.")}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
                      >
                        Chi tiết
                      </button>
                      <button
                        onClick={() => toast.info("Tính năng cập nhật trạng thái sẽ sớm khả dụng.")}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-amber-200 hover:text-amber-700"
                      >
                        Đổi trạng thái
=======
                    <td className="px-4 py-3 text-slate-700">{p.managerName || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.startDate)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.endDate)}</td>
                    <td className="px-4 py-3 space-x-2">
                      <button
                        onClick={() => toast.info("Trang chi tiet du an se duoc bo sung.")}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
                      >
                        Chi tiet
>>>>>>> Stashed changes
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ManagerProjectsPage;
