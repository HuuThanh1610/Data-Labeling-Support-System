import React from "react";

const tasks = [
  { id: "#A-1023", project: "Retail-Image", status: "In-Progress", due: "Hôm nay", items: 120 },
  { id: "#A-1018", project: "Chat-Intent", status: "To-Do", due: "Mai", items: 80 },
  { id: "#A-1007", project: "OCR-Invoice", status: "Returned", due: "Gấp", items: 45 },
  { id: "#A-0991", project: "Call-Center-QA", status: "In-Progress", due: "3 ngày", items: 60 },
];

const statusColor = {
  "To-Do": "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200",
  "In-Progress": "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100",
  Returned: "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100",
  Done: "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100",
};

function AnnotatorTaskListPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Task List</h1>
          <p className="text-sm text-slate-500">Danh sách task được giao, lọc theo trạng thái & dự án.</p>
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
              <th className="text-left">Items</th>
              <th className="text-left">Status</th>
              <th className="text-left">Deadline</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{t.id}</td>
                <td className="text-slate-700">{t.project}</td>
                <td>{t.items}</td>
                <td><span className={statusColor[t.status] || "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200"}>{t.status}</span></td>
                <td className="text-slate-700">{t.due}</td>
                <td className="text-right">
                  <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
                    Mở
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

export default AnnotatorTaskListPage;
