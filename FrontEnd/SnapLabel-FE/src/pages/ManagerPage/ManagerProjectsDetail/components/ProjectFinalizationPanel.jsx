import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  fetchProjectFinalizationOverview,
  submitProjectFinalization,
} from "../../../../feature/project/projectAPI";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const summarizeResultData = (resultData) => {
  if (!resultData || typeof resultData !== "object") {
    return "No annotation payload";
  }

  const boxes = Array.isArray(resultData.boxes) ? resultData.boxes.length : 0;
  const polygons = Array.isArray(resultData.polygons)
    ? resultData.polygons.length
    : 0;
  const labels = Array.isArray(resultData.labels) ? resultData.labels.length : 0;

  if (boxes || polygons || labels) {
    const parts = [];
    if (boxes) parts.push(`${boxes} boxes`);
    if (polygons) parts.push(`${polygons} polygons`);
    if (labels) parts.push(`${labels} labels`);
    return parts.join(" | ");
  }

  try {
    const raw = JSON.stringify(resultData);
    return raw.length > 120 ? `${raw.slice(0, 120)}...` : raw;
  } catch {
    return "Annotation result available";
  }
};

function ProjectFinalizationPanel({ projectId, onFinalized }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [selectedByDataItem, setSelectedByDataItem] = useState({});

  const loadOverview = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjectFinalizationOverview(projectId);
      setOverview(data || null);
    } catch (apiError) {
      setError(
        apiError?.response?.data?.message ||
          apiError?.message ||
          "Failed to load project finalization overview.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const itemList = useMemo(
    () => (Array.isArray(overview?.items) ? overview.items : []),
    [overview?.items],
  );

  const requiredMissingItems = useMemo(
    () =>
      itemList.filter(
        (item) =>
          item?.requiresSelection &&
          !Object.prototype.hasOwnProperty.call(
            selectedByDataItem,
            String(item.dataItemId),
          ),
      ),
    [itemList, selectedByDataItem],
  );

  const selectedCount = useMemo(
    () => Object.keys(selectedByDataItem).length,
    [selectedByDataItem],
  );

  const handleSelect = (dataItemId, annotationIdValue) => {
    const dataItemKey = String(dataItemId);
    const annotationId = toNumber(annotationIdValue);
    setSelectedByDataItem((previous) => {
      const next = { ...previous };
      if (annotationId === null) {
        delete next[dataItemKey];
        return next;
      }
      next[dataItemKey] = annotationId;
      return next;
    });
  };

  const handleSubmitFinalization = async () => {
    if (!overview?.readyForFinalization) {
      toast.error("Project is not ready. All review tasks must be completed.");
      return;
    }
    if (overview?.alreadyFinalized) {
      toast.info("This project was already finalized.");
      return;
    }
    if (requiredMissingItems.length > 0) {
      toast.error(
        `Please select one approved option for ${requiredMissingItems.length} required data item(s).`,
      );
      return;
    }

    const accepted = window.confirm(
      "Save final consensus now? This action is allowed once and will archive the project.",
    );
    if (!accepted) return;

    const payload = {
      selections: Object.entries(selectedByDataItem).map(
        ([dataItemId, annotationId]) => ({
          dataItemId: Number(dataItemId),
          annotationId: Number(annotationId),
        }),
      ),
    };

    setSaving(true);
    try {
      const result = await submitProjectFinalization(projectId, payload);
      toast.success(
        `Finalized successfully: ${result?.consensusCreated || 0} consensus row(s) created.`,
      );
      setSelectedByDataItem({});
      await loadOverview();
      if (onFinalized) onFinalized(result);
    } catch (apiError) {
      toast.error(
        apiError?.response?.data?.message ||
          apiError?.message ||
          "Failed to submit project finalization.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`finalization-skeleton-${index}`}
              className="h-20 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        <p>{error}</p>
        <button
          onClick={loadOverview}
          className="mt-3 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        No finalization data available.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Project Finalization
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Select final approved annotation per data item, then save once to
              archive the project.
            </p>
          </div>
          <button
            onClick={handleSubmitFinalization}
            disabled={
              saving ||
              !overview.readyForFinalization ||
              overview.alreadyFinalized ||
              requiredMissingItems.length > 0
            }
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Consensus & Archive"}
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">Review tasks completed</p>
            <p className="text-sm font-semibold text-slate-800">
              {overview.completedReviewTasks}/{overview.totalReviewTasks}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">Data items</p>
            <p className="text-sm font-semibold text-slate-800">
              {overview.totalDataItems}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">Approved options</p>
            <p className="text-sm font-semibold text-slate-800">
              {overview.totalApprovedOptions}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">Selected this session</p>
            <p className="text-sm font-semibold text-slate-800">{selectedCount}</p>
          </div>
        </div>

        {!overview.readyForFinalization && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Project is not ready. All review tasks must reach COMPLETED before
            manager finalization.
          </div>
        )}

        {overview.alreadyFinalized && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            This project already has consensus data and was finalized before.
          </div>
        )}

        {requiredMissingItems.length > 0 && overview.readyForFinalization && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {requiredMissingItems.length} multi-annotator data item(s) still
            require selection.
          </div>
        )}
      </div>

      <div className="space-y-3">
        {itemList.map((item) => {
          const dataItemKey = String(item.dataItemId);
          const selectedAnnotationId = selectedByDataItem[dataItemKey] ?? null;
          const options = Array.isArray(item.approvedOptions)
            ? item.approvedOptions
            : [];

          return (
            <div
              key={item.dataItemId}
              className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    #{item.dataItemId} - {item.fileName || "Unnamed file"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Dataset: {item.datasetName || "N/A"} | Approved options:{" "}
                    {item.approvedOptionCount}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    item.requiresSelection
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  }`}
                >
                  {item.requiresSelection
                    ? "Multiple annotators - selection required"
                    : "Single/no option - selection optional"}
                </span>
              </div>

              {options.length === 0 ? (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  No approved annotation option for this data item. Saving will
                  still create a consensus row with null fields.
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {!item.requiresSelection && (
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 px-3 py-2">
                      <input
                        type="radio"
                        name={`finalization-item-${item.dataItemId}`}
                        checked={selectedAnnotationId === null}
                        onChange={() => handleSelect(item.dataItemId, null)}
                        disabled={overview.alreadyFinalized}
                      />
                      <span className="text-sm text-slate-700">
                        Do not select any option (save null consensus for this
                        item)
                      </span>
                    </label>
                  )}

                  {options.map((option) => (
                    <label
                      key={option.annotationId}
                      className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 ${
                        selectedAnnotationId === option.annotationId
                          ? "border-indigo-300 bg-indigo-50"
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`finalization-item-${item.dataItemId}`}
                        checked={selectedAnnotationId === option.annotationId}
                        onChange={() =>
                          handleSelect(item.dataItemId, option.annotationId)
                        }
                        disabled={overview.alreadyFinalized}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">
                          Annotator: {option.annotatorName || "N/A"} (task #
                          {option.annotatorTaskId})
                        </p>
                        <p className="text-xs text-slate-500">
                          {summarizeResultData(option.resultData)}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {!itemList.length && (
          <div className="rounded-xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            No data items found in this project.
          </div>
        )}
      </div>
    </div>
  );
}

export default ProjectFinalizationPanel;
