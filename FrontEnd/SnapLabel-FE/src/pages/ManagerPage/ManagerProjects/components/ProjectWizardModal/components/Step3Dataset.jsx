import React from "react";
import { Link } from "react-router-dom";

const Step3Dataset = ({
  availableDatasets,
  selectedDatasetIds,
  setSelectedDatasetIds,
  loadingDatasets,
  datasetError,
}) => {
  const toggleDataset = (id) => {
    const key = String(id);
    setSelectedDatasetIds((prev) =>
      prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key],
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-800">Chon dataset co san</h4>
        <p className="text-xs text-slate-500 mt-1">
          Dataset duoc tao rieng o trang `Manager / Datasets`, sau do attach vao project.
        </p>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white divide-y divide-slate-100">
        {loadingDatasets && (
          <div className="px-4 py-3 text-sm text-slate-600">
            Dang tai danh sach dataset...
          </div>
        )}

        {!loadingDatasets && datasetError && (
          <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50">
            {datasetError}
          </div>
        )}

        {!loadingDatasets && !datasetError && availableDatasets.length === 0 && (
          <div className="px-4 py-3 text-sm text-slate-500">
            Chua co dataset nao cho attach.
          </div>
        )}

        {!loadingDatasets &&
          !datasetError &&
          availableDatasets.map((dataset) => {
            const checked = selectedDatasetIds.includes(String(dataset.id));
            return (
              <label
                key={dataset.id}
                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{dataset.name}</p>
                  <p className="text-xs text-slate-500">{dataset.itemCount ?? 0} items</p>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDataset(dataset.id)}
                  className="h-4 w-4"
                />
              </label>
            );
          })}
      </div>

      <div className="text-xs text-slate-600">
        Da chon <span className="font-semibold text-slate-900">{selectedDatasetIds.length}</span> dataset.
      </div>
      <div>
        <Link
          to="/manager/datasets"
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          Di tao dataset moi {"->"}
        </Link>
      </div>
    </div>
  );
};

export default Step3Dataset;
