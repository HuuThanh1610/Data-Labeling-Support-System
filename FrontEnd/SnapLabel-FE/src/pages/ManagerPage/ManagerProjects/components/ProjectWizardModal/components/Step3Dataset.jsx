import React from "react";
import { DatasetSelectionSkeleton } from "../../ProjectFlowSkeletons";

const Step3Dataset = ({
  availableDatasets,
  selectedDatasetIds,
  setSelectedDatasetIds,
  loadingDatasets,
  datasetError,
  errors,
  showErrors = false,
}) => {
  const toggleDataset = (id) => {
    const key = String(id);
    setSelectedDatasetIds((prev) =>
      prev.includes(key) ? prev.filter((value) => value !== key) : [...prev, key],
    );
  };
  const filteredDatasets = availableDatasets;

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-800">Select Available Datasets</h4>
        <p className="mt-1 text-xs text-slate-500">
          Datasets are managed separately in `Manager / Datasets` and can be attached to multiple projects.
        </p>
      </div>

      <div className="text-xs text-slate-600">
        Showing {filteredDatasets.length} datasets
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
        {loadingDatasets && <DatasetSelectionSkeleton rowCount={5} />}

        {!loadingDatasets && datasetError && (
          <div className="bg-rose-50 px-4 py-3 text-sm text-rose-700">{datasetError}</div>
        )}

        {!loadingDatasets && !datasetError && availableDatasets.length === 0 && (
          <div className="px-4 py-3 text-sm text-slate-500">
            No datasets available to attach.
          </div>
        )}

        {!loadingDatasets &&
          !datasetError &&
          filteredDatasets.map((dataset) => {
            const checked = selectedDatasetIds.includes(String(dataset.id));
            return (
              <label
                key={dataset.id}
                className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{dataset.name}</p>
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
        Selected{" "}
        <span className="font-semibold text-slate-900">{selectedDatasetIds.length}</span>{" "}
        datasets.
      </div>

      {showErrors && errors?.selectedDatasetIds && (
        <p className="text-xs text-rose-600">{errors.selectedDatasetIds}</p>
      )}
    </div>
  );
};

export default Step3Dataset;
