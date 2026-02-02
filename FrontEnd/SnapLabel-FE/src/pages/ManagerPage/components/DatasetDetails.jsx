import React, { useEffect, useState } from "react";
import { fetchDataItems } from "../../../feature/project/projectAPI";
import { baseURL } from "../../../constant/common";

function DatasetDetails({ projectId, dataset, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fileOrigin = baseURL.replace(/\/api$/, "");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetchDataItems(projectId, dataset.id);
        setItems(res || []);
      } catch (e) {
        setError("Không tải được danh sách ảnh");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId, dataset.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl border border-slate-100 max-h-full overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Dataset: {dataset.name}
            </h3>
            <p className="text-xs text-slate-500">
              {items.length} ảnh / data items
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 text-xl"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-3">
          {loading && (
            <p className="text-sm text-slate-600">Đang tải ảnh...</p>
          )}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!loading && !error && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.length ? (
                items.map((it) => (
                  <div
                    key={it.id}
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
                <p className="text-sm text-slate-500">Dataset chưa có ảnh</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DatasetDetails;
