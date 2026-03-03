import React, { useMemo, useState } from "react";

const Step3Dataset = ({
  availableDatasets,
  selectedDatasetIds,
  setSelectedDatasetIds,
  loadingDatasets,
  datasetError,
  errors,
  showErrors = false,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const toggleDataset = (id) => {
    const key = String(id);
    setSelectedDatasetIds((prev) =>
      prev.includes(key) ? prev.filter((value) => value !== key) : [...prev, key],
    );
  };

  const filteredDatasets = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    if (!keyword) return availableDatasets;
    return availableDatasets.filter((dataset) => {
      const name = (dataset.name || "").toLowerCase();
      const itemCount = String(dataset.itemCount ?? 0);
      return name.includes(keyword) || itemCount.includes(keyword);
    });
  }, [availableDatasets, searchTerm]);

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-800">Select Available Datasets</h4>
        <p className="mt-1 text-xs text-slate-500">
          Datasets are managed separately in `Manager / Datasets` and can be attached to multiple projects.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-600">Search dataset</label>
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or item count"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          />
        </div>
        <div className="flex items-end text-xs text-slate-600">
          Showing {filteredDatasets.length} / {availableDatasets.length} datasets
        </div>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
        {loadingDatasets && (
          <div className="px-4 py-3 text-sm text-slate-600">Loading dataset list...</div>
        )}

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

        {!loadingDatasets &&
          !datasetError &&
          availableDatasets.length > 0 &&
          filteredDatasets.length === 0 && (
            <div className="px-4 py-3 text-sm text-slate-500">
              No datasets match your search.
            </div>
          )}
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
