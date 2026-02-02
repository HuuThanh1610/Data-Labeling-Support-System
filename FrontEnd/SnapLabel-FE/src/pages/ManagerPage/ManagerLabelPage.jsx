import React from "react";

const schemas = [
  { name: "bbox_v1", type: "Bounding Box", labels: ["Person", "Car", "Sign"], version: "v1" },
  { name: "intent_v2", type: "Text Classification", labels: ["Order", "Support", "Complaint"], version: "v2" },
];

const guidelines = [
  { title: "Bounding Box", detail: "Box sát vật, không cắt" },
  { title: "Blur", detail: "Đánh dấu uncertain nếu quá mờ" },
];

function ManagerLabelPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Label Schemas & Guidelines</h1>
          <p className="text-sm text-slate-500">Quản lý bộ nhãn, phiên bản và guideline (fake data).</p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            New Guideline
          </button>
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            New Schema
          </button>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Schemas</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {schemas.map((s) => (
            <div key={s.name} className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">{s.name}</p>
                <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {s.version}
                </span>
              </div>
              <p className="text-xs text-slate-500">{s.type}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {s.labels.map((l) => (
                  <span key={l} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Guidelines</h2>
        {guidelines.map((g) => (
          <div key={g.title} className="flex items-start gap-3 border border-slate-100 rounded-lg p-3">
            <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
              {g.title}
            </span>
            <p className="text-sm text-slate-700">{g.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ManagerLabelPage;
