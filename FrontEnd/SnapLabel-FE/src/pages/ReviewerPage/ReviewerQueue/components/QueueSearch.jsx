import React from "react";

function QueueSearch({ search, onSearch }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
      <input
        type="text"
        placeholder="Tìm kiếm theo tên project hoặc annotator..."
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
      />
    </div>
  );
}

export default QueueSearch;
