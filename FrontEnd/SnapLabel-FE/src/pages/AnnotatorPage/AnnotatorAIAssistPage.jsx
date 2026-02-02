import React from "react";

const suggestions = [
  { id: "#A-1100", model: "YOLOv8", score: 0.92, label: "Car" },
  { id: "#A-1100", model: "YOLOv8", score: 0.81, label: "Person" },
  { id: "#A-1099", model: "SAM", score: 0.75, label: "Building" },
];

function AnnotatorAIAssistPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">AI Assist</h1>
          <p className="text-sm text-slate-500">Gợi ý nhãn từ AI (demo, chưa kết nối BE).</p>
        </div>
        <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Refresh</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Task</th>
              <th className="text-left">Model</th>
              <th className="text-left">Label</th>
              <th className="text-left">Confidence</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {suggestions.map((s, idx) => (
              <tr key={idx} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{s.id}</td>
                <td className="text-slate-700">{s.model}</td>
                <td className="text-slate-700">{s.label}</td>
                <td className="text-primary font-semibold">{Math.round(s.score * 100)}%</td>
                <td className="text-right space-x-2">
                  <button className="rounded-xl bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow hover:bg-emerald-700">Accept</button>
                  <button className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Edit</button>
                  <button className="rounded-xl border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:border-rose-300 hover:bg-rose-100">Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AnnotatorAIAssistPage;
