import React from "react";

function QueueHeader({ stats, loading = false }) {
  const safeStats = {
    total: stats?.total ?? 0,
    submitted: stats?.submitted ?? 0,
    inProgress: stats?.inProgress ?? 0,
    approved: stats?.approved ?? 0,
    rejected: stats?.rejected ?? 0,
  };
  const statCards = [
    { key: "total", label: "Total", color: "bg-slate-50 text-slate-800" },
    { key: "submitted", label: "Need review", color: "bg-amber-50 text-amber-700" },
    { key: "inProgress", label: "In progress", color: "bg-sky-50 text-sky-700" },
    { key: "approved", label: "Approved", color: "bg-emerald-50 text-emerald-700" },
    { key: "rejected", label: "Rejected", color: "bg-rose-50 text-rose-700" },
  ];

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <div className="flex items-start justify-between flex-col gap-4 xl:flex-row">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 mb-1">Review Queue</h1>
          <p className="text-slate-500 text-sm">
            Review tasks assigned to you and waiting for action.
          </p>
        </div>

        <div className="flex gap-2 text-center flex-wrap xl:justify-end">
          {statCards.map((card) => (
            <div
              key={card.key}
              className={`px-3 py-2 rounded-lg min-w-20 ${card.color}`}
            >
              {loading ? (
                <>
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                  <div className="text-[10px] text-slate-500 mt-0.5">{card.label}</div>
                </>
              ) : (
                <>
                  <div className="text-lg font-bold">{safeStats[card.key]}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{card.label}</div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default QueueHeader;
