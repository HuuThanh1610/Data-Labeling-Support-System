import React from "react";

const TasksHeader = ({ tasks }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Task List</h1>
        <p className="text-slate-500 text-sm">
          Manage and track the progress of your assigned tasks.
        </p>
      </div>
      <div className="flex gap-4 text-center">
        <div className="px-4 py-2 bg-slate-50 rounded-lg">
          <div className="text-2xl font-bold text-slate-800">
            {tasks.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Total</div>
        </div>
        <div className="px-4 py-2 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">
            {tasks.filter((t) => t.status === "in_progress").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">In Progress</div>
        </div>
        <div className="px-4 py-2 bg-yellow-50 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">
            {tasks.filter((t) => t.status === "pending").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Pending</div>
        </div>
        <div className="px-4 py-2 bg-purple-50 rounded-lg">
          <div className="text-2xl font-bold text-purple-600">
            {tasks.filter((t) => t.status === "completed").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Submitted</div>
        </div>
        <div className="px-4 py-2 bg-rose-50 rounded-lg">
          <div className="text-2xl font-bold text-rose-600">
            {tasks.filter((t) => t.status === "rejected").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Rejected</div>
        </div>
        <div className="px-4 py-2 bg-emerald-50 rounded-lg">
          <div className="text-2xl font-bold text-emerald-600">
            {tasks.filter((t) => t.status === "approved").length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Approved</div>
        </div>
      </div>
    </div>
  </div>
);

export default TasksHeader;
