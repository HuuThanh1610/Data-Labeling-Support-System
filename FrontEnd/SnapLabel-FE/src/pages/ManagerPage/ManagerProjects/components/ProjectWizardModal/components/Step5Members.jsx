import React, { useState } from "react";
import { MemberSelectionSkeleton } from "../../ProjectFlowSkeletons";

const memberRoles = ["ANNOTATOR", "REVIEWER"];

const Step5Members = ({
  members,
  setMembers,
  assignableUsers,
  loadingUsers,
  userError,
  errors,
  showErrors = false,
  enableSearch = true,
  showEmailInUserOption = true,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const addMember = () => {
    setMembers((prev) => [...prev, { userId: "", role: "ANNOTATOR" }]);
  };

  const removeMember = (index) => {
    setMembers((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-800">
          Members (annotator/reviewer)
        </h4>
        <button
          onClick={addMember}
          className="text-sm font-semibold text-indigo-700 hover:underline"
        >
          + Add member
        </button>
      </div>

      {enableSearch && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-600">Search user</label>
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by full name, username, or email"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
        </div>
      )}

      {members.map((m, idx) => {
        const selectedIds = members
          .filter((_, i) => i !== idx)
          .map((it) => String(it.userId));
        const keyword = enableSearch ? searchTerm.trim().toLowerCase() : "";
        const filteredUsers = assignableUsers.filter((u) => {
          const name = (u.fullName || "").toLowerCase();
          const username = (u.username || "").toLowerCase();
          const email = (u.email || "").toLowerCase();
          const matchesRole = u.roleName === m.role;
          const notSelected = !selectedIds.includes(String(u.id));
          const matchesSearch =
            !keyword ||
            name.includes(keyword) ||
            username.includes(keyword) ||
            email.includes(keyword);
          return matchesRole && notSelected && matchesSearch;
        });

        return (
          <div
            key={idx}
            className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 md:grid-cols-3"
          >
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">
                Role <span className="text-rose-500">*</span>
              </label>
              <select
                value={m.role}
                onChange={(e) =>
                  setMembers((prev) =>
                    prev.map((item, i) =>
                      i === idx
                        ? { ...item, role: e.target.value, userId: "" }
                        : item,
                    ),
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
              >
                {memberRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">
                User <span className="text-rose-500">*</span>
              </label>
              <select
                value={m.userId}
                onChange={(e) =>
                  setMembers((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, userId: e.target.value } : item,
                    ),
                  )
                }
                className={`rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
                  showErrors && errors?.memberRows?.[idx]?.userId
                    ? "border-rose-300 focus:ring-rose-300"
                    : "border-slate-200 focus:ring-indigo-400"
                }`}
                disabled={loadingUsers || !!userError}
              >
                <option value="">Select user</option>
                {filteredUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {(u.fullName || u.username || `User ${u.id}`) +
                      (showEmailInUserOption && u.email
                        ? ` (${u.email})`
                        : "")}
                  </option>
                ))}
              </select>
              {showErrors && errors?.memberRows?.[idx]?.userId && (
                <p className="text-xs text-rose-600">{errors.memberRows[idx].userId}</p>
              )}
            </div>
            <div className="flex items-center justify-end">
              {members.length > 1 && (
                <button
                  onClick={() => removeMember(idx)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        );
      })}
      {loadingUsers && <MemberSelectionSkeleton rowCount={2} />}
      {userError && <p className="text-xs text-rose-500">{userError}</p>}
      {showErrors && errors?.summary && (
        <p className="text-xs text-rose-600">{errors.summary}</p>
      )}
    </div>
  );
};

export default Step5Members;
