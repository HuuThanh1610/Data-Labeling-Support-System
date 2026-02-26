import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { baseURL } from "../../../../constant/common";
import {
  deleteProjectDataset,
  fetchProjectDatasetFiles,
  replaceProjectDatasetFiles,
  uploadFilesToProjectDataset,
} from "../../../../feature/project/projectAPI";

function DatasetDetails({
  projectId,
  dataset,
  onClose,
  onDatasetDeleted,
  onDatasetUpdated,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const uploadInputRef = useRef(null);
  const replaceInputRef = useRef(null);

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

  const handleUploadFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    setUploading(true);
    try {
      await uploadFilesToProjectDataset(projectId, dataset.id, formData);
      toast.success("Upload files thanh cong");
      await loadFiles();
      onDatasetUpdated?.();
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Loi upload files";
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    setReplacing(true);
    try {
      await replaceProjectDatasetFiles(projectId, dataset.id, formData);
      toast.success("Replace files thanh cong");
      await loadFiles();
      onDatasetUpdated?.();
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Loi replace files";
      toast.error(message);
    } finally {
      setReplacing(false);
    }
  };

  const handleDeleteDataset = async () => {
    const ok = window.confirm(`Xoa dataset "${dataset.name}"?`);
    if (!ok) return;

    setDeleting(true);
    try {
      await deleteProjectDataset(projectId, dataset.id);
      toast.success("Xoa dataset thanh cong");
      onDatasetDeleted?.(dataset.id);
      onClose();
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Loi xoa dataset";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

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
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              accept=".zip,.jpg,.jpeg,.png,.gif,.bmp,.webp,.svg"
              className="hidden"
              onChange={handleUploadFiles}
            />
            <input
              ref={replaceInputRef}
              type="file"
              multiple
              accept=".zip,.jpg,.jpeg,.png,.gif,.bmp,.webp,.svg"
              className="hidden"
              onChange={handleReplaceFiles}
            />

            <button
              onClick={() => uploadInputRef.current?.click()}
              disabled={uploading || replacing || deleting}
              className="rounded-lg border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              {uploading ? "Dang upload..." : "Upload them files"}
            </button>

            <button
              onClick={() => replaceInputRef.current?.click()}
              disabled={uploading || replacing || deleting}
              className="rounded-lg border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
            >
              {replacing ? "Dang replace..." : "Replace toan bo"}
            </button>

            <button
              onClick={handleDeleteDataset}
              disabled={uploading || replacing || deleting}
              className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              {deleting ? "Dang xoa..." : "Xoa dataset"}
            </button>

            <button
              onClick={onClose}
              disabled={uploading || replacing || deleting}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
