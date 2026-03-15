import React, { useCallback, useState } from "react";
import {
  getCurrentProjectDateTimeValue,
  getMinProjectEndDateTimeValue,
  hasMinimumProjectDuration,
  isProjectDateTimeBeforeCurrent,
} from "../../../../../../util/projectDateValidation";

const Step1ProjectInfo = ({
  projectInfo,
  setProjectInfo,
  errors,
  showErrors = false,
}) => {
  const [currentDateTime, setCurrentDateTime] = useState(() =>
    getCurrentProjectDateTimeValue(),
  );
  const minEndDateTime = projectInfo.startDate
    ? getMinProjectEndDateTimeValue(projectInfo.startDate, currentDateTime)
    : "";

  const refreshDateConstraints = useCallback(
    (event) => {
      const nextCurrentDateTime = getCurrentProjectDateTimeValue();
      setCurrentDateTime(nextCurrentDateTime);

      if (!event?.currentTarget) return;

      if (event.currentTarget.name === "startDate") {
        event.currentTarget.min = nextCurrentDateTime;
        return;
      }

      if (event.currentTarget.name === "endDateTime") {
        event.currentTarget.min = projectInfo.startDate
          ? getMinProjectEndDateTimeValue(
              projectInfo.startDate,
              nextCurrentDateTime,
            )
          : "";
      }
    },
    [projectInfo.startDate],
  );

  const handleStartDateChange = (e) => {
    const newStartDate = e.target.value;
    setProjectInfo((p) => {
      if (!newStartDate) {
        return { ...p, startDate: "", endDateTime: "" };
      }

      if (isProjectDateTimeBeforeCurrent(newStartDate)) {
        return p;
      }

      if (p.endDateTime && newStartDate) {
        if (!hasMinimumProjectDuration(newStartDate, p.endDateTime)) {
          return { ...p, startDate: newStartDate, endDateTime: "" };
        }
      }
      return { ...p, startDate: newStartDate };
    });
  };

  const handleEndDateChange = (e) => {
    const newEndDate = e.target.value;

    if (!newEndDate) {
      setProjectInfo((p) => ({ ...p, endDateTime: "" }));
      return;
    }

    if (!projectInfo.startDate) return;
    if (isProjectDateTimeBeforeCurrent(newEndDate)) return;

    if (hasMinimumProjectDuration(projectInfo.startDate, newEndDate)) {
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
          name="startDate"
          type="datetime-local"
          value={projectInfo.startDate}
          min={currentDateTime}
          onFocus={refreshDateConstraints}
          onClick={refreshDateConstraints}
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
          name="endDateTime"
          type="datetime-local"
          value={projectInfo.endDateTime}
          min={minEndDateTime}
          disabled={!projectInfo.startDate}
          onFocus={refreshDateConstraints}
          onClick={refreshDateConstraints}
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
