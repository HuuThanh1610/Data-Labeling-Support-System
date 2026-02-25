import React from "react";

/**
 * Điều hướng giữa các ảnh trong task review.
 * Props:
 *   items           — mảng item
 *   decisions       — object { [itemId]: { decision } }
 *   currentIndex    — số chỉ vị trí hiện tại
 *   allReviewed     — boolean
 *   approvedCount   — number
 *   rejectedCount   — number
 *   onNavigate(idx) — callback chuyển ảnh
 *   onSubmit()      — callback nộp kết quả
 */
function ReviewNavigation({
  items,
  decisions,
  currentIndex,
  allReviewed,
  approvedCount,
  rejectedCount,
  onNavigate,
  onSubmit,
}) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
      {/* Prev / Next */}
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => onNavigate(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          ← Trước
        </button>
        <button
          onClick={() =>
            onNavigate(Math.min(items.length - 1, currentIndex + 1))
          }
          disabled={currentIndex === items.length - 1}
          className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Tiếp →
        </button>
      </div>

      {/* Thumbnail grid */}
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

      {/* Submit button */}
      <button
        onClick={onSubmit}
        disabled={!allReviewed}
        className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
          allReviewed
            ? "bg-violet-600 hover:bg-violet-700 text-white shadow-md"
            : "bg-slate-100 text-slate-400 cursor-not-allowed"
        }`}
      >
        {allReviewed
          ? `Nộp kết quả (${approvedCount} duyệt / ${rejectedCount} từ chối)`
          : `Còn ${items.length - Object.values(decisions).filter((d) => d.decision !== null).length} ảnh chưa review`}
      </button>
    </div>
  );
}

export default ReviewNavigation;
