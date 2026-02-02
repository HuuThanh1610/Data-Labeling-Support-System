import React from "react";

const memberRoles = ["ANNOTATOR", "REVIEWER"];

const Step5Members = ({
  members,
  setMembers,
  assignableUsers,
  loadingUsers,
  userError,
}) => {
  const addMember = () => {
    setMembers((prev) => [...prev, { userId: "", role: "ANNOTATOR" }]);
  };

  const removeMember = (index) => {
    setMembers((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">
          Thành viên (annotator/reviewer)
        </h4>
        <button
          onClick={addMember}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          + Thêm thành viên
        </button>
      </div>
      {members.map((m, idx) => {
        const selectedIds = members
          .filter((_, i) => i !== idx)
          .map((it) => String(it.userId));
        const filteredUsers = assignableUsers.filter(
          (u) => u.roleName === m.role && !selectedIds.includes(String(u.id)),
        );
        return (
          <div
            key={idx}
            className="grid gap-3 md:grid-cols-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">
                Vai trò <span className="text-rose-500">*</span>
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
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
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
                Người dùng <span className="text-rose-500">*</span>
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
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                disabled={loadingUsers || !!userError}
              >
                <option value="">Chọn người dùng</option>
                {filteredUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username || u.fullName || `User ${u.id}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-end">
              {members.length > 1 && (
                <button
                  onClick={() => removeMember(idx)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>
        );
      })}
      {loadingUsers && (
        <p className="text-xs text-slate-500">Đang tải danh sách...</p>
      )}
      {userError && <p className="text-xs text-rose-500">{userError}</p>}
    </div>
  );
};

export default Step5Members;
