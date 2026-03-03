import React from "react";

function DecisionPanel({
  currentDecision,
  selectedReason,
  comment,
  rejectReasons,
  onDecision,
  onReasonSelect,
  onCommentChange,
}) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Decision</h3>

      <div className="flex gap-3 mb-4">
        <button
          onClick={() => onDecision("approve")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
            currentDecision?.decision === "approve"
              ? "bg-emerald-500 border-emerald-500 text-white"
              : "bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          }`}
        >
          Approve
        </button>
        <button
          onClick={() => onDecision("reject")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
            currentDecision?.decision === "reject"
              ? "bg-rose-500 border-rose-500 text-white"
              : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
          }`}
        >
          Reject
        </button>
      </div>

      {currentDecision?.decision === "reject" && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-500">
            Rejection reason <span className="text-rose-500">*</span>
          </label>
          <select
            value={selectedReason}
            onChange={(e) => onReasonSelect(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300 text-slate-700"
          >
            <option value="">-- Select a reason --</option>
            {rejectReasons.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {selectedReason === "Other" && (
            <textarea
              value={comment}
              onChange={(e) => onCommentChange(e.target.value)}
              placeholder="Enter a specific reason..."
              rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
            />
          )}
        </div>
      )}
    </div>
  );
}

export default DecisionPanel;
