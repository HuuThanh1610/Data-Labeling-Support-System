import React from "react";

function ReviewNavigation({
  items,
  decisions,
  currentIndex,
  allReviewed,
  approvedCount,
  rejectedCount,
  onNavigate,
  onSubmit,
  onRequestRelabel,
  readOnly = false,
  submitting = false,
  submitLabel = "Submit results",
  requestRelabelLabel = "Request re-label",
  showRequestRelabel = false,
  disableRequestRelabel = false,
}) {
  const remaining =
    items.length -
    Object.values(decisions).filter((d) => d.decision !== null).length;
  const submitDisabled = readOnly || !allReviewed || submitting;
  const requestRelabelDisabled =
    submitDisabled || disableRequestRelabel || typeof onRequestRelabel !== "function";

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => onNavigate(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          aria-label="Previous image"
          className="h-8 w-10 shrink-0 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-bold"
        >
          {"<"}
        </button>

        <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto pb-1">
          {items.map((item, idx) => {
            const d = decisions[item.id]?.decision;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(idx)}
                className={`w-8 h-8 shrink-0 rounded text-xs font-bold transition-all border-2 ${
                  idx === currentIndex
                    ? "border-violet-500 bg-violet-50 text-violet-700"
                    : d === "approve"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                      : d === "reject"
                        ? "border-rose-300 bg-rose-50 text-rose-600"
                        : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => onNavigate(Math.min(items.length - 1, currentIndex + 1))}
          disabled={currentIndex === items.length - 1}
          aria-label="Next image"
          className="h-8 w-10 shrink-0 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-bold"
        >
          {">"}
        </button>
      </div>

      <div
        className={`grid gap-2 ${
          showRequestRelabel ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
        }`}
      >
        <button
          onClick={onSubmit}
          disabled={submitDisabled}
          className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
            submitDisabled
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-violet-600 hover:bg-violet-700 text-white shadow-md"
          }`}
        >
          {readOnly
            ? "View-only mode"
            : submitting
              ? "Submitting review..."
              : allReviewed
                ? `${submitLabel} (${approvedCount} approved / ${rejectedCount} rejected)`
                : `Remaining ${remaining} images not reviewed`}
        </button>

        {showRequestRelabel && (
          <button
            onClick={onRequestRelabel}
            disabled={requestRelabelDisabled}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
              requestRelabelDisabled
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            }`}
          >
            {requestRelabelLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export default ReviewNavigation;
