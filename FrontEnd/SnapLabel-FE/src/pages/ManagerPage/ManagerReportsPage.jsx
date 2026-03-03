import React, { useState } from "react";

const kpis = [
  { name: "Throughput", value: "1,240 task/days", trend: 6 },
  { name: "Accuracy", value: "94.2%", trend: 2.1 },
  { name: "Turnaround time", value: "6.1 hours", trend: -4 },
  { name: "Rework/batch", value: "1.3 times", trend: -0.3 },
];

const TrendTag = ({ value }) => {
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        positive
          ? "bg-indigo-50 text-indigo-700"
          : "bg-rose-50 text-rose-700"
      }`}
    >
      {positive ? "▲" : "▼"} {Math.abs(value)}%
    </span>
  );
};

function ManagerReportsPage() {
  const [range, setRange] = useState("7d");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Reports
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            Reports & KPIs
          </h1>
          <p className="text-sm text-slate-600">
            Filter by time, projects, users; export CSV/PDF.
          </p>
        </div>
        <div className="flex gap-3">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="7d">7 days</option>
            <option value="30d">30 days</option>
            <option value="90d">90 days</option>
          </select>
          <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
            Export CSV
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
            Export PDF
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.name}
            className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{kpi.name}</p>
            <div className="mt-2 flex items-end justify-between">
              <span className="text-2xl font-semibold text-slate-900">
                {kpi.value}
              </span>
              <TrendTag value={kpi.trend} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Filters</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Name projects"
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="User"
          />
          <select className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option>Domain</option>
            <option>NLP</option>
            <option>CV</option>
            <option>Audio</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-semibold text-slate-900">
            Batch reports
          </h3>
          <span className="text-xs font-semibold text-slate-600">Sample data</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Batch</th>
                <th className="px-4 py-3 text-left">Throughput</th>
                <th className="px-4 py-3 text-left">Accuracy</th>
                <th className="px-4 py-3 text-left">TAT</th>
                <th className="px-4 py-3 text-left">Rework</th>
                <th className="px-4 py-3 text-left">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ["Retail-Image-2026Q1", "310/day", "94%", "5.2h", "1.1"],
                ["Chat-Intent-VN", "240/day", "92%", "6.8h", "1.5"],
                ["Callcenter-QA", "180/day", "95%", "4.9h", "0.8"],
              ].map((row) => (
                <tr key={row[0]} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row[0]}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{row[1]}</td>
                  <td className="px-4 py-3 text-slate-700">{row[2]}</td>
                  <td className="px-4 py-3 text-slate-700">{row[3]}</td>
                  <td className="px-4 py-3 text-slate-700">{row[4]}</td>
                  <td className="px-4 py-3 space-x-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                      CSV
                    </button>
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-sky-200 hover:text-sky-700">
                      PDF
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

export default ManagerReportsPage;


