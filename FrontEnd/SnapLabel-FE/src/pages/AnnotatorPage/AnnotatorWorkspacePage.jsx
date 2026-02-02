import React from "react";

const labels = ["Person", "Car", "Traffic Light", "Bike"];

function AnnotatorWorkspacePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Labeling Workspace</h1>
          <p className="text-sm text-slate-500">Giả lập workspace: viewer + panel nhãn (demo, chưa nối BE).</p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Undo</button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Redo</button>
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">Submit</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card lg:col-span-2 h-[420px] flex items-center justify-center bg-slate-100 border-dashed border">
          <p className="text-slate-500">Image/Video Viewer (placeholder)</p>
        </div>
        <div className="card p-4 space-y-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Label selector</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {labels.map((l) => (
                <button key={l} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Tools</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {["BBox", "Polygon", "Polyline", "Keypoint", "Pan", "Zoom"].map((t) => (
                <button key={t} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Comments</p>
            <textarea className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" rows={3} placeholder="Ghi chú cho reviewer..." />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnnotatorWorkspacePage;
