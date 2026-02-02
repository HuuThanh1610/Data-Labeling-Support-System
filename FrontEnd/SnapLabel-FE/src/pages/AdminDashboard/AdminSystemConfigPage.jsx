import React from "react";

function AdminSystemConfigPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">System Configuration</h1>
          <p className="text-sm text-slate-500">Storage, export format, AI model (fake form).</p>
        </div>
        <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
          Save
        </button>
      </div>

      <div className="card p-4 space-y-4">
        <div className="grid md:grid-cols-2 gap-3">
          <input className="input" placeholder="Storage URL" defaultValue="s3://snaplabel/" />
          <input className="input" placeholder="Logging level" defaultValue="INFO" />
          <select className="input">
            <option>COCO</option>
            <option>YOLO</option>
            <option>CSV</option>
            <option>JSON</option>
          </select>
          <select className="input">
            <option>YOLOv8</option>
            <option>SAM</option>
            <option>BLIP</option>
          </select>
        </div>
        <textarea className="input" rows={3} placeholder="Ghi chú" />
      </div>
    </div>
  );
}

export default AdminSystemConfigPage;
