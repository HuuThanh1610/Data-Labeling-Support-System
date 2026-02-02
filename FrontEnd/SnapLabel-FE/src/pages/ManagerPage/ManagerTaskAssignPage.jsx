import React from "react";

const batches = [
  { name: "Retail-Batch-12", items: 200, unassigned: 80, reviewers: 2, annotators: 4 },
  { name: "Chat-Intent-B3", items: 120, unassigned: 30, reviewers: 1, annotators: 3 },
];

function ManagerTaskAssignPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Task Assignment</h1>
          <p className="text-sm text-slate-500">Chia batch cho Annotator/Reviewer (data giả lập).</p>
        </div>
        <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
          Assign
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Batch</th>
              <th className="text-left">Items</th>
              <th className="text-left">Chưa gán</th>
              <th className="text-left">Annotators</th>
              <th className="text-left">Reviewers</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr key={b.name} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{b.name}</td>
                <td>{b.items}</td>
                <td><span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">{b.unassigned} chưa gán</span></td>
                <td>{b.annotators}</td>
                <td>{b.reviewers}</td>
                <td className="text-right">
                  <button className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
                    Assign
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManagerTaskAssignPage;
