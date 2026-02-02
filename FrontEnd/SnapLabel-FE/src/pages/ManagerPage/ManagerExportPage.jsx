import React from "react";

const exports = [
  { project: "Retail-Image", dataset: "Retail-Q1", format: "COCO", status: "Đang chuẩn bị" },
  { project: "Chat-Intent", dataset: "Chat-Intent", format: "JSON", status: "Hoàn tất" },
];

function ManagerExportPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Export Data</h1>
          <p className="text-sm text-slate-500">Chọn project/dataset và format xuất (giả lập).</p>
        </div>
        <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
          Export
        </button>
      </div>

      <div className="card p-4 space-y-3">
        <div className="grid md:grid-cols-3 gap-3">
          <input className="input" placeholder="Project" defaultValue="Retail-Image" />
          <input className="input" placeholder="Dataset" defaultValue="Retail-Q1" />
          <select className="input">
            <option>COCO</option>
            <option>YOLO</option>
            <option>CSV</option>
            <option>JSON</option>
          </select>
        </div>
        <textarea className="input" rows={3} placeholder="Ghi chú (optional)" />
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Project</th>
              <th className="text-left">Dataset</th>
              <th className="text-left">Format</th>
              <th className="text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {exports.map((e, idx) => (
              <tr key={idx} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{e.project}</td>
                <td>{e.dataset}</td>
                <td>{e.format}</td>
                <td><span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">{e.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManagerExportPage;
