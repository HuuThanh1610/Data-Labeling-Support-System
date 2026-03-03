import React from "react";

const Step1ProjectInfo = ({
  projectInfo,
  setProjectInfo,
  errors,
  showErrors = false,
}) => {
  const now = new Date();
  const currentDateTime = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .slice(0, 16);

  const getMinEndDateTime = () => {
    if (!projectInfo.startDate) return "";
    const startDate = new Date(projectInfo.startDate);
    const minEndDate = new Date(startDate.getTime() + 60000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${minEndDate.getFullYear()}-${pad(minEndDate.getMonth() + 1)}-${pad(
      minEndDate.getDate(),
    )}T${pad(minEndDate.getHours())}:${pad(minEndDate.getMinutes())}`;
  };

  const minEndDateTime = getMinEndDateTime();

  const handleStartDateChange = (e) => {
    const newStartDate = e.target.value;
    setProjectInfo((p) => {
      if (p.endDateTime && newStartDate) {
        const startTime = new Date(newStartDate).getTime();
        const endTime = new Date(p.endDateTime).getTime();
        if (endTime <= startTime) {
          return { ...p, startDate: newStartDate, endDateTime: "" };
        }
      }
      return { ...p, startDate: newStartDate };
    });
  };

  const handleEndDateChange = (e) => {
    const newEndDate = e.target.value;
    if (!projectInfo.startDate) return;

    const startTime = new Date(projectInfo.startDate).getTime();
    const endTime = new Date(newEndDate).getTime();
    if (endTime > startTime) {
      setProjectInfo((p) => ({ ...p, endDateTime: newEndDate }));
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-700">
          Project name <span className="text-rose-500">*</span>
        </label>
        <input
          value={projectInfo.name}
          onChange={(e) =>
            setProjectInfo((p) => ({ ...p, name: e.target.value }))
          }
          placeholder="Example: Traffic Sign Labeling"
          className={`rounded-xl border px-4 py-2 text-sm focus:ring-2 focus:outline-none ${
            showErrors && errors?.name
              ? "border-rose-300 focus:ring-rose-300"
              : "border-slate-200 focus:ring-indigo-400"
          }`}
        />
        {showErrors && errors?.name && (
          <p className="text-xs text-rose-600">{errors.name}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-700">Status</label>
        <select
          value={projectInfo.status}
          onChange={(e) =>
            setProjectInfo((p) => ({ ...p, status: e.target.value }))
          }
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
        >
          {["DRAFT", "ACTIVE", "ARCHIVED"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-700">
          Start date <span className="text-rose-500">*</span>
        </label>
        <input
          type="datetime-local"
          value={projectInfo.startDate}
          min={currentDateTime}
          onChange={handleStartDateChange}
          className={`rounded-xl border px-4 py-2 text-sm focus:ring-2 focus:outline-none ${
            showErrors && errors?.startDate
              ? "border-rose-300 focus:ring-rose-300"
              : "border-slate-200 focus:ring-indigo-400"
          }`}
        />
        {showErrors && errors?.startDate && (
          <p className="text-xs text-rose-600">{errors.startDate}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-700">
          End date <span className="text-rose-500">*</span>
        </label>
        <input
          type="datetime-local"
          value={projectInfo.endDateTime}
          min={minEndDateTime}
          disabled={!projectInfo.startDate}
          onChange={handleEndDateChange}
          className={`rounded-xl border px-4 py-2 text-sm focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 ${
            showErrors && (errors?.endDateTime || errors?.dateRange)
              ? "border-rose-300 focus:ring-rose-300"
              : "border-slate-200 focus:ring-indigo-400"
          }`}
        />
        {showErrors && errors?.endDateTime && (
          <p className="text-xs text-rose-600">{errors.endDateTime}</p>
        )}
        {showErrors && errors?.dateRange && (
          <p className="text-xs text-rose-600">{errors.dateRange}</p>
        )}
      </div>
      <div className="flex flex-col gap-2 md:col-span-2">
        <label className="text-sm font-medium text-slate-700">Description</label>
        <textarea
          value={projectInfo.description}
          onChange={(e) =>
            setProjectInfo((p) => ({
              ...p,
              description: e.target.value,
            }))
          }
          rows={3}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          placeholder="Goals and annotation requirements..."
        />
      </div>
    </div>
  );
};

export default Step1ProjectInfo;
