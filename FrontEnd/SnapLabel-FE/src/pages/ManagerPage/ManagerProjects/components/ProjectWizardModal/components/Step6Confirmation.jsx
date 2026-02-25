import React from "react";

const Step6Confirmation = ({
  projectInfo,
  labelSchema,
  labels,
  datasets,
  guidelines,
  members,
  assignableUsers,
}) => {
  return (
    <div className="space-y-4 text-sm text-slate-700">
      <h4 className="text-base font-semibold text-slate-900">Tổng quan</h4>
      <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-2">
        <div>
          <span className="font-semibold">Tên:</span> {projectInfo.name}
        </div>
        <div>
          <span className="font-semibold">Trạng thái:</span>{" "}
          {projectInfo.status}
        </div>
        <div>
          <span className="font-semibold">Thời gian:</span>{" "}
          {projectInfo.startDate || "—"} đến {projectInfo.endDateTime || "—"}
        </div>
        <div>
          <span className="font-semibold">Mô tả:</span>{" "}
          {projectInfo.description || "—"}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Schema</h5>
          <p>{labelSchema.schemaName || "—"}</p>
          <p className="text-xs text-slate-500">{labelSchema.annotationType}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Datasets</h5>
          {datasets.length ? (
            <ul className="space-y-1 text-xs">
              {datasets.map((d, i) => (
                <li key={i}>
                  {d.name} - {d.files?.length || 0} file
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Chưa có dataset</p>
          )}
        </div>
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Thành viên</h5>
          {members.length ? (
            <ul className="space-y-1 text-xs">
              {members.map((m, i) => {
                const user = assignableUsers.find(
                  (u) => String(u.id) === String(m.userId),
                );
                const fullName = user
                  ? user.fullName || user.username || `User ${user.id}`
                  : `User ${m.userId}`;
                return (
                  <li key={i}>
                    #{m.userId} - {fullName} - {m.role}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Chưa thêm</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
        <h5 className="font-semibold text-slate-800 mb-1">Labels</h5>
        {labels.length ? (
          <div className="flex flex-wrap gap-2">
            {labels.map((l, i) => (
              <span
                key={i}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold"
              >
                {l.labelName || "Chưa đặt tên"}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Chưa có label</p>
        )}
      </div>

      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
        <h5 className="font-semibold text-slate-800 mb-1">Guidelines</h5>
        {guidelines.length ? (
          <div className="space-y-2">
            {guidelines.map((g, i) => (
              <div key={i} className="text-xs">
                <p className="font-semibold text-slate-700">
                  {g.title || "Chưa có tiêu đề"}
                </p>
                {g.contentMarkdown && (
                  <p className="text-slate-600 mt-1">{g.contentMarkdown}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Chưa thêm guideline</p>
        )}
      </div>
    </div>
  );
};

export default Step6Confirmation;
