import React from "react";

const Step3Dataset = ({ datasets, setDatasets }) => {
  const addDataset = () => {
    setDatasets((prev) => [...prev, { name: "", files: [] }]);
  };

  const removeDataset = (index) => {
    setDatasets((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">Datasets</h4>
        <button
          onClick={addDataset}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          + Thêm dataset
        </button>
      </div>

      {datasets.map((dataset, idx) => (
        <div
          key={idx}
          className="grid gap-4 md:grid-cols-2 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
        >
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">
              Tên dataset <span className="text-rose-500">*</span>
            </label>
            <input
              value={dataset.name}
              onChange={(e) =>
                setDatasets((prev) =>
                  prev.map((d, i) =>
                    i === idx ? { ...d, name: e.target.value } : d,
                  ),
                )
              }
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
              placeholder="VD: TrafficSigns v1"
            />
          </div>
          <div className="md:col-span-2 flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">
              Upload file (.zip, .rar, .7z){" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={
                  dataset.files.length > 0
                    ? dataset.files.map((f) => f.name).join(", ")
                    : ""
                }
                placeholder="Choose a file..."
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm bg-white focus:outline-none"
              />
              <label
                htmlFor={`file-input-${idx}`}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Choose File
              </label>
              <input
                id={`file-input-${idx}`}
                type="file"
                accept=".zip,.rar,.7z,.tar,.gz,.tar.gz"
                multiple
                onChange={(e) =>
                  setDatasets((prev) =>
                    prev.map((d, i) =>
                      i === idx
                        ? {
                            ...d,
                            files: Array.from(e.target.files || []),
                          }
                        : d,
                    ),
                  )
                }
                className="hidden"
              />
            </div>
          </div>
          {datasets.length > 1 && (
            <div className="md:col-span-2 flex justify-end">
              <button
                onClick={() => removeDataset(idx)}
                className="text-xs text-rose-600 hover:underline"
              >
                Xóa dataset
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Step3Dataset;
