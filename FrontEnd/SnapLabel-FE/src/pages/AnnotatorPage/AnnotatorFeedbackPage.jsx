import React from "react";

const feedbacks = [
  { id: "#A-1007", project: "OCR-Invoice", comment: "Box lệch góc phải", status: "Returned" },
  { id: "#A-0999", project: "Retail-Image", comment: "Thiếu nhãn xe máy", status: "Returned" },
];

function AnnotatorFeedbackPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Feedback</h1>
        <p className="text-sm text-slate-500">Các task bị trả về và nhận xét từ reviewer (fake data).</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Task</th>
              <th className="text-left">Project</th>
              <th className="text-left">Feedback</th>
              <th className="text-left">Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {feedbacks.map((f) => (
              <tr key={f.id} className="border-b border-slate-50">
                <td className="font-semibold text-slate-900">{f.id}</td>
                <td className="text-slate-700">{f.project}</td>
                <td className="text-slate-600">{f.comment}</td>
                <td><span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">{f.status}</span></td>
                <td className="text-right">
                  <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
                    Sửa & resubmit
                  </button>
                </td>
              </tr>
            ))}
            {!feedbacks.length && (
              <tr>
                <td colSpan={5} className="text-center text-sm text-slate-500 py-6">Không có feedback.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AnnotatorFeedbackPage;
