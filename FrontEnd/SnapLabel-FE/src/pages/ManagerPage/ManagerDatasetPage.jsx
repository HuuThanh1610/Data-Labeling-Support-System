import React from "react";

const datasets = [
  { name: "Retail-Q1", items: 1200, status: "Ingested", storage: "s3://retail-q1.zip" },
  { name: "Chat-Intent", items: 850, status: "Processing", storage: "s3://chat-intent" },
  { name: "OCR-Invoice", items: 430, status: "Ready", storage: "s3://ocr-invoice" },
];

function ManagerDatasetPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Datasets</h1>
          <p className="text-sm text-slate-500">Quản lý và upload dataset (demo data).</p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Upload ZIP</button>
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">New Dataset</button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Tên</th>
              <th className="text-left">Items</th>
              <th className="text-left">Trạng thái</th>
              <th className="text-left">Storage</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {datasets.map((d) => (
              <tr key={d.name} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{d.name}</td>
                <td>{d.items}</td>
                <td><span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">{d.status}</span></td>
                <td className="text-slate-600">{d.storage}</td>
                <td className="text-right space-x-2">
                  <button className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Preview</button>
                  <button className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Upload files</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManagerDatasetPage;
