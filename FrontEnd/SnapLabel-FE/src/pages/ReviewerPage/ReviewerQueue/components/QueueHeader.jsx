import React from "react";

function QueueHeader({ stats }) {
  const safeStats = {
    total: stats?.total ?? 0,
    submitted: stats?.submitted ?? 0,
    approved: stats?.approved ?? 0,
    rejected: stats?.rejected ?? 0,
  };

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
          <div className="px-3 py-2 bg-slate-50 rounded-lg min-w-20">
            <div className="text-lg font-bold text-slate-800">{safeStats.total}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Total</div>
          </div>
          <div className="px-3 py-2 bg-amber-50 rounded-lg min-w-20">
            <div className="text-lg font-bold text-amber-700">{safeStats.submitted}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Need review</div>
          </div>
          <div className="px-3 py-2 bg-emerald-50 rounded-lg min-w-20">
            <div className="text-lg font-bold text-emerald-700">{safeStats.approved}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Approved</div>
          </div>
          <div className="px-3 py-2 bg-rose-50 rounded-lg min-w-20">
            <div className="text-lg font-bold text-rose-700">{safeStats.rejected}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Rejected</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QueueHeader;
