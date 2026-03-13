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
  readOnly = false,
  submitting = false,
}) {
  const remaining =
    items.length -
    Object.values(decisions).filter((d) => d.decision !== null).length;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => onNavigate(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>
        <button
          onClick={() => onNavigate(Math.min(items.length - 1, currentIndex + 1))}
          disabled={currentIndex === items.length - 1}
          className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>

      <div className="flex gap-1 flex-wrap mb-3">
        {items.map((item, idx) => {
          const d = decisions[item.id]?.decision;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(idx)}
              className={`w-8 h-8 rounded text-xs font-bold transition-all border-2 ${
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
        onClick={onSubmit}
        disabled={readOnly || !allReviewed || submitting}
        className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
          readOnly || submitting
            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
            : allReviewed
            ? "bg-violet-600 hover:bg-violet-700 text-white shadow-md"
            : "bg-slate-100 text-slate-400 cursor-not-allowed"
        }`}
      >
        {readOnly
          ? "View-only mode"
          : submitting
          ? "Submitting review..."
          : allReviewed
          ? `Submit results (${approvedCount} approved / ${rejectedCount} rejected)`
          : `Remaining ${remaining} images not reviewed`}
      </button>
    </div>
  );
}

export default ReviewNavigation;
