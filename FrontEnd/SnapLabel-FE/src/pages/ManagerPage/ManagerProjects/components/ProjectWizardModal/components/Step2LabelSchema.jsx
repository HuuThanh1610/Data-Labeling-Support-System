import React from "react";

const annotationTypes = [
  "CLASSIFICATION",
  "BOUNDING_BOX",
  "POLYGON",
  "SEGMENTATION",
  "KEYPOINT",
  "LINE",
];

const Step2LabelSchema = ({
  labelSchema,
  setLabelSchema,
  labels,
  setLabels,
}) => {
  const addLabel = () => {
    setLabels((prev) => [
      ...prev,
      { labelName: "", colorCode: "#22c55e", shortcutKey: "" },
    ]);
  };

  const removeLabel = (index) => {
    setLabels((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">
            Schema name <span className="text-rose-500">*</span>
          </label>
          <input
            value={labelSchema.schemaName}
            onChange={(e) =>
              setLabelSchema((p) => ({
                ...p,
                schemaName: e.target.value,
              }))
            }
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">
            Annotation type
          </label>
          <select
            value={labelSchema.annotationType}
            onChange={(e) =>
              setLabelSchema((p) => ({
                ...p,
                annotationType: e.target.value,
              }))
            }
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          >
            {annotationTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">
            Schema Description
          </label>
          <input
            value={labelSchema.description}
            onChange={(e) =>
              setLabelSchema((p) => ({
                ...p,
                description: e.target.value,
              }))
            }
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">Labels</h4>
        <button
          onClick={addLabel}
          className="text-sm font-semibold text-indigo-700 hover:underline"
        >
          + Add label
        </button>
      </div>
      <div className="space-y-3">
        {labels.map((l, idx) => (
          <div
            key={idx}
            className="grid gap-3 md:grid-cols-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">Name</label>
              <input
                value={l.labelName}
                onChange={(e) =>
                  setLabels((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, labelName: e.target.value } : item,
                    ),
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                placeholder="Car, Person..."
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">Color Code (#hex)</label>
              <input
                value={l.colorCode}
                onChange={(e) =>
                  setLabels((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, colorCode: e.target.value } : item,
                    ),
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                placeholder="#22c55e"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-600">Shortcut</label>
              <input
                value={l.shortcutKey}
                onChange={(e) =>
                  setLabels((prev) =>
                    prev.map((item, i) =>
                      i === idx
                        ? { ...item, shortcutKey: e.target.value }
                        : item,
                    ),
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                placeholder="Q / W / E..."
              />
            </div>
            <div className="flex items-center justify-end">
              {labels.length > 1 && (
                <button
                  onClick={() => removeLabel(idx)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Step2LabelSchema;

