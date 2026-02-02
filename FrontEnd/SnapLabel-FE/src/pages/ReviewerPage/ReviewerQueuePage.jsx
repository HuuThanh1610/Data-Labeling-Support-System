import React from "react";

const queue = [
  { id: "#R-2201", project: "Retail-Image", annotator: "My", items: 40, due: "Hôm nay", priority: "Cao" },
  { id: "#R-2199", project: "Chat-Intent", annotator: "Đạt", items: 25, due: "Mai", priority: "TB" },
  { id: "#R-2190", project: "OCR-Invoice", annotator: "Hà", items: 18, due: "Gấp", priority: "Cao" },
  { id: "#R-2187", project: "Callcenter-QA", annotator: "Tuấn", items: 60, due: "3 ngày", priority: "Thấp" },
];

function ReviewerQueuePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Review Queue</h1>
          <p className="text-sm text-slate-500">Danh sách task chờ duyệt, có thể lọc theo project/annotator.</p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Filter</button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Search</button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Task</th>
              <th className="text-left">Project</th>
              <th className="text-left">Annotator</th>
              <th className="text-left">Items</th>
              <th className="text-left">Priority</th>
              <th className="text-left">Deadline</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((q) => (
              <tr key={q.id} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{q.id}</td>
                <td className="text-slate-700">{q.project}</td>
                <td className="text-slate-700">{q.annotator}</td>
                <td>{q.items}</td>
                <td><span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">{q.priority}</span></td>
                <td className="text-slate-700">{q.due}</td>
                <td className="text-right">
                  <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">Review</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
