import React from "react";

const logs = [
  { time: "10:21", user: "admin", action: "Login", detail: "IP 10.0.0.1" },
  { time: "10:25", user: "manager1", action: "Create project", detail: "Retail-Image" },
  { time: "10:30", user: "reviewer2", action: "Approve batch", detail: "#R-2199" },
];

function AdminAuditLogPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Audit Log</h1>
          <p className="text-sm text-slate-500">Hoạt động hệ thống (fake data).</p>
        </div>
        <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">Export</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">Time</th>
              <th className="text-left">User</th>
              <th className="text-left">Action</th>
              <th className="text-left">Detail</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l, idx) => (
              <tr key={idx} className="border-b border-slate-50">
                <td className="text-slate-700">{l.time}</td>
                <td className="font-semibold text-slate-900">{l.user}</td>
                <td className="text-slate-700">{l.action}</td>
                <td className="text-slate-600">{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminAuditLogPage;
