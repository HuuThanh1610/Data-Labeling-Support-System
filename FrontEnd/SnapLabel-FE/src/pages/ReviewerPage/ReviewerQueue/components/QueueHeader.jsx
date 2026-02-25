import React from "react";

function QueueHeader() {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <h1 className="text-2xl font-bold text-slate-800 mb-1">Review Queue</h1>
      <p className="text-slate-500 text-sm">
        Danh sách các annotation task cần được review.
      </p>
    </div>
  );
}

export default QueueHeader;
