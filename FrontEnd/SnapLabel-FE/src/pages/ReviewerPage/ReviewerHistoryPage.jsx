import React from "react";

const history = [
  { id: "#R-2100", project: "Retail-Image", annotator: "My", result: "Approved", errors: 0, time: "1h trước" },
  { id: "#R-2098", project: "Chat-Intent", annotator: "Đạt", result: "Rejected", errors: 2, time: "3h trước" },
  { id: "#R-2091", project: "OCR-Invoice", annotator: "Hà", result: "Approved", errors: 1, time: "Hôm qua" },
];

function ReviewerHistoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Review History</h1>
          <p className="text-sm text-slate-500">Nhiệm vụ đã duyệt và lỗi phổ biến.</p>
        </div>
        <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Export</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Task</th>
              <th className="text-left">Project</th>
              <th className="text-left">Annotator</th>
              <th className="text-left">Result</th>
              <th className="text-left">Errors</th>
              <th className="text-left">When</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{h.id}</td>
                <td className="text-slate-700">{h.project}</td>
                <td className="text-slate-700">{h.annotator}</td>
                <td>
                  <span
                    className={
                      h.result === "Approved"
                        ? "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100"
                        : "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                    }
                  >
                    {h.result}
                  </span>
                </td>
                <td>{h.errors}</td>
                <td className="text-slate-600">{h.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ReviewerHistoryPage;
