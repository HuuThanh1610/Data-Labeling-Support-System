import React from "react";

function DecisionPanel({
  currentDecision,
  selectedReason,
  rejectReasons,
  loadingReasons = false,
  onDecision,
  onReasonSelect,
  readOnly = false,
}) {
  const normalizedRejectReasons = (Array.isArray(rejectReasons) ? rejectReasons : [])
    .map((reason) => {
      if (typeof reason === "string") {
        return { value: reason, label: reason, disabled: false };
      }
      const value = String(reason?.value ?? "").trim();
      const label = String(reason?.label ?? "").trim();
      if (!value || !label) return null;
      return { value, label, disabled: Boolean(reason?.disabled) };
    })
    .filter(Boolean);

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Decision</h3>
      {readOnly && (
        <p className="text-xs text-slate-500 mb-3">
          View-only mode for approved/rejected annotation.
        </p>
      )}

      <div className="flex gap-3 mb-4">
        <button
          disabled={readOnly}
          onClick={() => onDecision("approve")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
            currentDecision?.decision === "approve"
              ? "bg-emerald-500 border-emerald-500 text-white"
              : "bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          } ${readOnly ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          Approve
        </button>
        <button
          disabled={readOnly}
          onClick={() => onDecision("reject")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
            currentDecision?.decision === "reject"
              ? "bg-rose-500 border-rose-500 text-white"
              : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
          } ${readOnly ? "opacity-60 cursor-not-allowed" : ""}`}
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
            disabled={readOnly || loadingReasons}
            value={selectedReason}
            onChange={(e) => onReasonSelect(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300 text-slate-700"
          >
            <option value="">
              {loadingReasons ? "Loading reasons..." : "-- Select a reason --"}
            </option>
            {normalizedRejectReasons.map((reason) => (
              <option key={reason.value} value={reason.value} disabled={reason.disabled}>
                {reason.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

export default DecisionPanel;
