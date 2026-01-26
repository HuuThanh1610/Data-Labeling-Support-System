import React, { useMemo, useState } from "react";

const statusColors = {
  New: "bg-blue-50 text-blue-700 border-blue-200",
  "In-Progress": "bg-amber-50 text-amber-700 border-amber-200",
  Done: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Returned: "bg-rose-50 text-rose-700 border-rose-200",
};

const domains = ["NLP", "CV", "Audio", "OCR"];
const priorities = ["Low", "Medium", "High"];

const mockProjects = [
  {
    name: "Retail-Image-2026Q1",
    domain: "CV",
    priority: "High",
    status: "In-Progress",
    progress: 78,
    reviewer: "Linh",
    annotators: 8,
    eta: "2 ngày",
  },
  {
    name: "Chat-Intent-VN",
    domain: "NLP",
    priority: "Medium",
    status: "New",
    progress: 12,
    reviewer: "Đạt",
    annotators: 5,
    eta: "5 ngày",
  },
  {
    name: "Callcenter-QA",
    domain: "Audio",
    priority: "Low",
    status: "Done",
    progress: 100,
    reviewer: "Tuấn",
    annotators: 6,
    eta: "Hoàn tất",
  },
  {
    name: "Risk-Doc-OCR",
    domain: "OCR",
    priority: "High",
    status: "Returned",
    progress: 41,
    reviewer: "Hà",
    annotators: 4,
    eta: "1 ngày",
  },
];

const ProgressBar = ({ value }) => (
  <div className="h-2 w-full rounded-full bg-slate-100">
    <div
      className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600"
      style={{ width: `${value}%` }}
    />
  </div>
);

function ManagerProjectsPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [domainFilter, setDomainFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const filtered = useMemo(() => {
    return mockProjects.filter((p) => {
      const statusOk = statusFilter === "All" || p.status === statusFilter;
      const domainOk = domainFilter === "All" || p.domain === domainFilter;
      const priorityOk = priorityFilter === "All" || p.priority === priorityFilter;
      return statusOk && domainOk && priorityOk;
    });
  }, [statusFilter, domainFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Projects
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            Quản lý dự án / batch
          </h1>
          <p className="text-sm text-slate-600">
            Lọc theo trạng thái, domain, priority và thao tác nhanh.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            Tạo batch
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            Import CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {["All", "New", "In-Progress", "Done", "Returned"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Domain</span>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {["All", ...domains].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Priority</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {["All", ...priorities].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Project table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Danh sách dự án</h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {filtered.length} dự án
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Tên</th>
                <th className="px-4 py-3 text-left">Domain</th>
                <th className="px-4 py-3 text-left">Priority</th>
                <th className="px-4 py-3 text-left">Tiến độ</th>
                <th className="px-4 py-3 text-left">Reviewer</th>
                <th className="px-4 py-3 text-left">Annotators</th>
                <th className="px-4 py-3 text-left">ETA</th>
                <th className="px-4 py-3 text-left">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.name} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {p.name}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {p.domain}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        p.priority === "High"
                          ? "bg-rose-50 text-rose-700"
                          : p.priority === "Medium"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {p.progress}%
                      </span>
                      <div className="w-32">
                        <ProgressBar value={p.progress} />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.reviewer}</td>
                  <td className="px-4 py-3 text-slate-700">{p.annotators}</td>
                  <td className="px-4 py-3 text-slate-700">{p.eta}</td>
                  <td className="px-4 py-3 space-x-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
                      Detail
                    </button>
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-sky-200 hover:text-sky-700">
                      Assign reviewer
                    </button>
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-amber-200 hover:text-amber-700">
                      Pause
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
