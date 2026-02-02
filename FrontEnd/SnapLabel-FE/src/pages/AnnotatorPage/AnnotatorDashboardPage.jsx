import React from "react";

const cards = [
  { label: "Task được giao", value: 24, hint: "+3 hôm nay" },
  { label: "Đến hạn 48h", value: 6, hint: "ưu tiên" },
  { label: "Bị trả về", value: 3, hint: "cần sửa" },
  { label: "Hoàn thành tuần này", value: 18, hint: "75%" },
];

const backlog = [
  { id: "#A-1023", project: "Retail-Image", status: "Đang làm", due: "Hôm nay" },
  { id: "#A-1018", project: "Chat-Intent", status: "Chưa làm", due: "Mai" },
  { id: "#A-1007", project: "OCR-Invoice", status: "Bị trả về", due: "Gấp" },
];

function AnnotatorDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Annotator Dashboard</h1>
        <p className="text-sm text-slate-500">Nhiệm vụ, hạn và phản hồi mới nhất.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-sm text-slate-500">{c.label}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-3xl font-semibold text-slate-900">{c.value}</span>
              <span className="text-xs font-semibold text-primary">{c.hint}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Task gần nhất</h2>
            <p className="text-xs text-slate-500">Ưu tiên theo deadline</p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {backlog.map((t) => (
            <div key={t.id} className="px-6 py-3 flex items-center justify-between hover:bg-primary-50/50">
              <div>
                <p className="text-sm font-semibold text-slate-900">{t.project}</p>
                <p className="text-xs text-slate-500">{t.id} · Hạn: {t.due}</p>
              </div>
              <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AnnotatorDashboardPage;
