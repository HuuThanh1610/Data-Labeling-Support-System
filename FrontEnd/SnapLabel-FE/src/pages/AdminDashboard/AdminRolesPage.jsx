import React from "react";

const roles = [
  { name: "ADMIN", permissions: ["Manage users", "System config", "Audit log"] },
  { name: "MANAGER", permissions: ["Projects", "Datasets", "Tasks"] },
  { name: "REVIEWER", permissions: ["Review queue", "Approve/Reject"] },
  { name: "ANNOTATOR", permissions: ["Label tasks"] },
];

function AdminRolesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Roles & Permissions</h1>
          <p className="text-sm text-slate-500">Danh sách role và quyền (fake data).</p>
        </div>
        <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
          New Role
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <div key={r.name} className="card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-lg font-semibold text-slate-900">{r.name}</p>
              <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                {r.permissions.length} perms
              </span>
            </div>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
              {r.permissions.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminRolesPage;
