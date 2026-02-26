import React, { useCallback, useEffect, useState } from "react";
import { baseURL } from "../../../../constant/common";
import { fetchProjectDatasetFiles } from "../../../../feature/project/projectAPI";

function DatasetDetails({ projectId, dataset, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fileOrigin = baseURL.replace(/\/api$/, "");

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchProjectDatasetFiles(projectId, dataset.id);
      setItems(res || []);
    } catch {
      setError("Khong tai duoc danh sach files");
    } finally {
      setLoading(false);
    }
  }, [projectId, dataset.id]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="w-full max-w-6xl rounded-2xl bg-white shadow-2xl border border-slate-100 max-h-full overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Dataset: {dataset.name}
            </h3>
            <p className="text-xs text-slate-500">{items.length} files</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Dong
            </button>
          </div>
        </div>

        <div className="p-6 space-y-3">
          {loading && <p className="text-sm text-slate-600">Dang tai files...</p>}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!loading && !error && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.length ? (
                items.map((it, idx) => (
                  <div
                    key={`${it.fileName || "file"}-${idx}`}
                    className="rounded-lg border border-slate-100 overflow-hidden"
                  >
                    <img
                      src={
                        it.fileUrl
                          ? `${fileOrigin}${it.fileUrl}`
                          : `${fileOrigin}/files/projects/${projectId}/datasets/${dataset.id}/${encodeURIComponent(
                              it.fileName,
                            )}`
                      }
                      alt={it.fileName}
                      className="h-32 w-full object-cover bg-slate-100"
                    />
                    <div className="px-2 py-1 text-[11px] text-slate-600 truncate">
                      {it.fileName}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Dataset chua co files</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DatasetDetails;
