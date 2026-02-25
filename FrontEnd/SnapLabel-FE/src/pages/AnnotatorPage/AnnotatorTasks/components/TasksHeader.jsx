import React from "react";

const TasksHeader = ({ tasks }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">
          Danh sách task
        </h1>
        <p className="text-slate-500 text-sm">
          Quản lý và theo dõi tiến độ các task được giao.
        </p>
      </div>
      <div className="flex gap-4 text-center">
        <div className="px-4 py-2 bg-slate-50 rounded-lg">
          <div className="text-2xl font-bold text-slate-800">
            {tasks.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Tổng</div>
        </div>
        <div className="px-4 py-2 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">
            {tasks.filter((t) => t.status === "in_progress").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Đang làm</div>
        </div>
        <div className="px-4 py-2 bg-yellow-50 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">
            {tasks.filter((t) => t.status === "pending").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Chờ xử lý</div>
        </div>
        <div className="px-4 py-2 bg-emerald-50 rounded-lg">
          <div className="text-2xl font-bold text-emerald-600">
            {tasks.filter((t) => t.status === "completed").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Hoàn thành</div>
        </div>
      </div>
    </div>
  </div>
);

export default TasksHeader;
