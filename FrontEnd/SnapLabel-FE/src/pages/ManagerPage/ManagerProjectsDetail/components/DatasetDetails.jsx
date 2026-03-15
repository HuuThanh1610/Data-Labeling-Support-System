import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { baseURL } from "../../../../constant/common";
import { fetchProjectDatasetFilesRequest } from "../../../../feature/project/projectSlice";
import {
  DatasetFilesGridSkeleton,
  SkeletonBlock,
} from "../../ManagerProjects/components/ProjectFlowSkeletons";

const FILES_PER_PAGE = 20;

const isImageFile = (fileName = "", fileUrl = "") => {
  const source = `${fileName} ${fileUrl}`.toLowerCase();
  return [
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".bmp",
    ".webp",
    ".svg",
    ".avif",
  ].some((ext) => source.includes(ext));
};

function DatasetDetails({ projectId, dataset, onClose }) {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector(
    (state) => state.project.projectDatasetFiles,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [brokenFileKeys, setBrokenFileKeys] = useState({});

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

  const totalPages = Math.max(1, Math.ceil(items.length / FILES_PER_PAGE));
  const currentSafePage = Math.max(1, Math.min(currentPage, totalPages));
  const startIndex = (currentSafePage - 1) * FILES_PER_PAGE;
  const visibleItems = items.slice(startIndex, startIndex + FILES_PER_PAGE);
  const fromItem = items.length === 0 ? 0 : startIndex + 1;
  const toItem = Math.min(startIndex + FILES_PER_PAGE, items.length);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="max-h-full w-full max-w-6xl overflow-auto rounded-2xl border border-slate-100 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Dataset: {dataset.name}
            </h3>
            {loading ? (
              <SkeletonBlock className="mt-1 h-3 w-20" />
            ) : (
              <p className="text-xs text-slate-500">{items.length} files</p>
            )}
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="space-y-3 p-6">
          {loading && <DatasetFilesGridSkeleton itemCount={10} />}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!loading && !error && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {visibleItems.length ? (
                  visibleItems.map((item, idx) => {
                    const key = `${item.fileName || "file"}-${startIndex + idx}`;
                    const fallbackPath = `${fileOrigin}/files/projects/${projectId}/datasets/${dataset.id}/${encodeURIComponent(
                      item.fileName,
                    )}`;
                    const previewUrl = resolveImageSrc(item.fileUrl, fallbackPath);
                    const canPreview =
                      isImageFile(item.fileName, item.fileUrl) && !brokenFileKeys[key];
                    return (
                      <div
                        key={key}
                        className="overflow-hidden rounded-lg border border-slate-100"
                      >
                        {canPreview ? (
                          <img
                            src={previewUrl}
                            alt={item.fileName}
                            className="h-32 w-full bg-slate-100 object-cover"
                            onError={() =>
                              setBrokenFileKeys((prev) => ({ ...prev, [key]: true }))
                            }
                          />
                        ) : (
                          <div className="flex h-32 w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
                            FILE
                          </div>
                        )}
                        <div className="truncate px-2 py-1 text-[11px] text-slate-600">
                          {item.fileName}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-slate-500">Dataset has no files yet.</p>
                )}
              </div>

              {!!items.length && (
                <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600">
                    Showing {fromItem}-{toItem} of {items.length} files
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.max(1, Math.min(totalPages, page - 1)),
                        )
                      }
                      disabled={currentSafePage === 1}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-slate-600">
                      Page {currentSafePage}/{totalPages}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.max(1, Math.min(totalPages, page + 1)),
                        )
                      }
                      disabled={currentSafePage === totalPages}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default DatasetDetails;
