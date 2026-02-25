import React from "react";

const STAT_ITEMS = [
  { key: "all", label: "Tất cả", color: "slate" },
  { key: "pending", label: "Chờ review", color: "amber" },
  { key: "in_review", label: "Đang review", color: "blue" },
  { key: "done", label: "Hoàn thành", color: "emerald" },
];

function QueueStats({ counts, filterStatus, onFilterChange }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {STAT_ITEMS.map(({ key, label, color }) => (
        <button
          key={key}
          onClick={() => onFilterChange(key)}
          className={`bg-white rounded-xl p-4 shadow-sm border transition-all text-left ${
            filterStatus === key
              ? `border-${color}-400 ring-1 ring-${color}-300`
              : "border-slate-100 hover:border-slate-300"
          }`}
        >
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {counts[key]}
          </p>
        </button>
      ))}
    </div>
  );
}

export default QueueStats;
