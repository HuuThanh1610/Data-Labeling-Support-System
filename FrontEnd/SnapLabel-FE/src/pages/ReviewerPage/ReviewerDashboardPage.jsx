import React from "react";

const stats = [
  { label: "Chờ review", value: 32, hint: "+5 hôm nay" },
  { label: "Quá hạn", value: 4, hint: "ưu tiên" },
  { label: "Approval rate", value: "93%", hint: "7d" },
  { label: "Rejected", value: 6, hint: "7d" },
];

const queue = [
  { id: "#R-2201", project: "Retail-Image", annotator: "My", items: 40, due: "Hôm nay" },
  { id: "#R-2199", project: "Chat-Intent", annotator: "Đạt", items: 25, due: "Mai" },
  { id: "#R-2190", project: "OCR-Invoice", annotator: "Hà", items: 18, due: "Gấp" },
];

function ReviewerDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Reviewer Dashboard</h1>
        <p className="text-sm text-slate-500">Hàng chờ, tỉ lệ duyệt và deadline.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-sm text-slate-500">{s.label}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-3xl font-semibold text-slate-900">{s.value}</span>
              <span className="text-xs font-semibold text-primary">{s.hint}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Hàng chờ review</h2>
            <p className="text-xs text-slate-500">Ưu tiên theo deadline</p>
          </div>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Filter</button>
        </div>
        <div className="divide-y divide-slate-100">
          {queue.map((q) => (
            <div key={q.id} className="px-6 py-3 flex items-center justify-between hover:bg-primary-50/50">
              <div>
                <p className="text-sm font-semibold text-slate-900">{q.project}</p>
                <p className="text-xs text-slate-500">{q.id} · {q.items} item · {q.annotator}</p>
              </div>
              <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Hạn: {q.due}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ReviewerDashboardPage;
