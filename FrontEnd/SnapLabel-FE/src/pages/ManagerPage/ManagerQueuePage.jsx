import React from "react";

const statusMap = {
  New: "bg-blue-50 text-blue-700 border-blue-200",
  "In-Progress": "bg-amber-50 text-amber-700 border-amber-200",
  Returned: "bg-rose-50 text-rose-700 border-rose-200",
  Done: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

const queue = [
  {
    id: "#8841",
    project: "Retail-Image-2026Q1",
    priority: "High",
    status: "In-Progress",
    items: 42,
    due: "Today",
    preview: "Shoe image, bounding-box labels",
  },
  {
    id: "#8834",
    project: "Chat-Intent-VN",
    priority: "Medium",
    status: "New",
    items: 30,
    due: "Tomorrow",
    preview: "Intent classify (refund, order, shipping)",
  },
  {
    id: "#8826",
    project: "Risk-Doc-OCR",
    priority: "High",
    status: "Returned",
    items: 18,
    due: "Urgent",
    preview: "Handwritten receipt, high blur",
  },
  {
    id: "#8819",
    project: "Callcenter-QA",
    priority: "Low",
    status: "In-Progress",
    items: 60,
    due: "3 days",
    preview: "Vietnamese transcript, sentiment assessment",
  },
];

function ManagerQueuePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Review queue
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            Review queue and quality
          </h1>
          <p className="text-sm text-slate-600">
            Sort by priority or risk, preview quickly, and accept/reject immediately.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
            Auto-assign reviewer
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
            Create priority rule
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Items to review
            </h2>
            <p className="text-sm text-slate-500">
              Use the side drawer to preview data and labels, then accept/reject with reasons.
            </p>
          </div>
          <div className="flex gap-2 text-xs font-semibold text-slate-600">
            <button className="rounded-lg border border-slate-200 px-3 py-1 hover:border-blue-200 hover:text-blue-700">
              Sort by priority
            </button>
            <button className="rounded-lg border border-slate-200 px-3 py-1 hover:border-rose-200 hover:text-rose-700">
              Sort by risk
            </button>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 px-6 py-4 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  {item.project} · {item.id}
                </p>
                <p className="text-xs text-slate-500">{item.preview}</p>
                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  <span
                    className={`rounded-full px-3 py-1 font-semibold ${
                      item.priority === "High"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : item.priority === "Medium"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    Priority {item.priority}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 font-semibold border ${
                      statusMap[item.status] || "bg-slate-50 text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-700 border border-sky-200">
                    {item.items} item
                  </span>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700 border border-indigo-200">
                    Due: {item.due}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <button className="rounded-lg border border-slate-200 px-3 py-1 text-slate-700 hover:border-sky-200 hover:text-sky-700">
                  Preview
                </button>
                <button className="rounded-lg border border-indigo-200 px-3 py-1 text-indigo-700 hover:bg-indigo-50">
                  Accept
                </button>
                <button className="rounded-lg border border-rose-200 px-3 py-1 text-rose-700 hover:bg-rose-50">
                  Reject
                </button>
                <button className="rounded-lg border border-slate-200 px-3 py-1 text-slate-700 hover:border-amber-200 hover:text-amber-700">
                  Quick comment
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ManagerQueuePage;


