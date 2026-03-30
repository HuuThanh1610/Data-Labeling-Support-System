import React from "react";
import DOMPurify from "dompurify";

const Step6Confirmation = ({
  projectInfo,
  labelSchema,
  labels,
  selectedDatasetIds,
  availableDatasets,
  guidelines,
  members,
  assignableUsers,
}) => {
  const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
  };

  const selectedDatasets = availableDatasets.filter((d) =>
    selectedDatasetIds.includes(String(d.id)),
  );
  const selectedMembers = members.filter((member) => member.userId);

  return (
    <div className="space-y-4 text-sm text-slate-700">
      <h4 className="text-base font-semibold text-slate-900">Overview</h4>
      <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-2">
        <div>
          <span className="font-semibold">Name:</span> {projectInfo.name}
        </div>
        <div>
          <span className="font-semibold">Status:</span> DRAFT
          <span className="ml-2 text-xs text-slate-500">
            (auto changes to ACTIVE on the start date)
          </span>
        </div>
        <div>
          <span className="font-semibold">Time:</span>{" "}
          {formatDateTime(projectInfo.startDate)} to{" "}
          {formatDateTime(projectInfo.endDateTime)}
        </div>
        <div>
          <span className="font-semibold">Description:</span> {projectInfo.description || "-"}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Schema</h5>
          <p>{labelSchema.schemaName || "-"}</p>
          <p className="text-xs text-slate-500">{labelSchema.annotationType}</p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Datasets</h5>
          {selectedDatasets.length ? (
            <ul className="space-y-1 text-xs">
              {selectedDatasets.map((d) => (
                <li key={d.id}>{d.name || "Unnamed dataset"}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">No datasets selected</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
          <h5 className="font-semibold text-slate-800 mb-1">Members</h5>
          {selectedMembers.length ? (
            <ul className="space-y-1 text-xs">
              {selectedMembers.map((m, i) => {
                const user = assignableUsers.find(
                  (u) => String(u.id) === String(m.userId),
                );
                const fullName = user
                  ? user.fullName || user.username || "Unknown user"
                  : "Unknown user";
                return <li key={`${m.userId}-${i}`}>{fullName}</li>;
              })}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">Not added yet</p>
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
                {l.labelName || "Unnamed"}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No labels yet</p>
        )}
      </div>

      <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
        <h5 className="font-semibold text-slate-800 mb-1">Guidelines</h5>
        {guidelines.length ? (
          <div className="space-y-2">
            {guidelines.map((g, i) => (
              <div key={i} className="text-xs">
                <p className="font-semibold text-slate-700">{g.title || "Untitled"}</p>
                {g.contentMarkdown && (
                  <div
                    className="text-slate-600 mt-1 rounded-md border border-slate-100 bg-slate-50 p-2"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(g.contentMarkdown),
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No guidelines added yet</p>
        )}
      </div>
    </div>
  );
};

export default Step6Confirmation;

