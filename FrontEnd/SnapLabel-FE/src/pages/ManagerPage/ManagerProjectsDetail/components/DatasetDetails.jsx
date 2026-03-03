import React, { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { baseURL } from "../../../../constant/common";
import { fetchProjectDatasetFilesRequest } from "../../../../feature/project/projectSlice";

function DatasetDetails({ projectId, dataset, onClose }) {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector(
    (state) => state.project.projectDatasetFiles,
  );

  const fileOrigin = baseURL.replace(/\/api$/, "");
  const resolveImageSrc = (fileUrl, fallbackPath) => {
    if (!fileUrl) return fallbackPath;
    if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
    return `${fileOrigin}${fileUrl}`;
  };

  const loadFiles = useCallback(() => {
    dispatch(fetchProjectDatasetFilesRequest({ projectId, datasetId: dataset.id }));
  }, [dispatch, projectId, dataset.id]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="max-h-full w-full max-w-6xl overflow-auto rounded-2xl border border-slate-100 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Dataset: {dataset.name}</h3>
            <p className="text-xs text-slate-500">{items.length} files</p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="space-y-3 p-6">
          {loading && <p className="text-sm text-slate-600">Loading files...</p>}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!loading && !error && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {items.length ? (
                items.map((item, idx) => (
                  <div
                    key={`${item.fileName || "file"}-${idx}`}
                    className="overflow-hidden rounded-lg border border-slate-100"
                  >
                    <img
                      src={resolveImageSrc(
                        item.fileUrl,
                        `${fileOrigin}/files/projects/${projectId}/datasets/${dataset.id}/${encodeURIComponent(
                          item.fileName,
                        )}`,
                      )}
                      alt={item.fileName}
                      className="h-32 w-full bg-slate-100 object-cover"
                    />
                    <div className="truncate px-2 py-1 text-[11px] text-slate-600">{item.fileName}</div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Dataset has no files yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DatasetDetails;
