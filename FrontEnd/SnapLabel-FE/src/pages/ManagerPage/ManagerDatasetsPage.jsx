import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { baseURL } from "../../constant/common";
import {
  createIndependentDataset,
  deleteIndependentDataset,
  fetchAllDatasets,
  fetchDatasetFiles,
  replaceIndependentDatasetFiles,
  updateIndependentDataset,
  uploadFilesToIndependentDataset,
} from "../../feature/project/projectAPI";

function ManagerDatasetsPage() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [files, setFiles] = useState([]);
  const [createErrors, setCreateErrors] = useState({ name: "", files: "" });
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editStorageUrl, setEditStorageUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [fileModalDataset, setFileModalDataset] = useState(null);
  const [fileItems, setFileItems] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [fileActionLoading, setFileActionLoading] = useState(false);

  const actionInputRef = useRef(null);
  const [pendingAction, setPendingAction] = useState({ datasetId: null, mode: "upload" });

  const fileOrigin = baseURL.replace(/\/api$/, "");

  const loadDatasets = async () => {
    setLoading(true);
    try {
      const data = await fetchAllDatasets();
      setDatasets(data || []);
    } catch {
      toast.error("Khong tai duoc danh sach dataset");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatasets();
  }, []);

  const validateCreateDataset = () => {
    const nextErrors = { name: "", files: "" };

    if (!name.trim()) {
      nextErrors.name = "Ten dataset la bat buoc";
    }
    if (!files.length) {
      nextErrors.files = "Vui long chon it nhat 1 file";
    }

    setCreateErrors(nextErrors);
    return {
      isValid: !nextErrors.name && !nextErrors.files,
      errors: nextErrors,
    };
  };

  const handleCreateDataset = async (e) => {
    e.preventDefault();
    const { isValid, errors } = validateCreateDataset();
    if (!isValid) {
      toast.error(errors.name || errors.files || "Vui long kiem tra form");
      return;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    files.forEach((file) => formData.append("files", file));

    setUploading(true);
    try {
      await createIndependentDataset(formData);
      toast.success("Tao dataset thanh cong");
      setName("");
      setFiles([]);
      setCreateErrors({ name: "", files: "" });
      await loadDatasets();
    } catch (error) {
      const msg =
        error?.response?.data?.message || error?.message || "Loi tao dataset";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (dataset) => {
    setEditingId(dataset.id);
    setEditName(dataset.name || "");
    setEditStorageUrl(dataset.storageUrl || "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditStorageUrl("");
  };

  const saveEdit = async () => {
    if (!editingId) return;
    if (!editName.trim()) {
      toast.error("Ten dataset la bat buoc");
      return;
    }

    setSavingEdit(true);
    try {
      await updateIndependentDataset(editingId, {
        name: editName.trim(),
        storageUrl: editStorageUrl.trim() || null,
      });
      toast.success("Cap nhat dataset thanh cong");
      cancelEdit();
      await loadDatasets();
    } catch (error) {
      const msg =
        error?.response?.data?.message || error?.message || "Loi cap nhat dataset";
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (datasetId, datasetName) => {
    const ok = window.confirm(`Xoa dataset "${datasetName}"?`);
    if (!ok) return;

    setDeletingId(datasetId);
    try {
      await deleteIndependentDataset(datasetId);
      toast.success("Xoa dataset thanh cong");
      await loadDatasets();
    } catch (error) {
      const msg =
        error?.response?.data?.message || error?.message || "Loi xoa dataset";
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const openFileModal = async (dataset) => {
    setFileModalDataset(dataset);
    setFilesLoading(true);
    try {
      const res = await fetchDatasetFiles(dataset.id);
      setFileItems(res || []);
    } catch {
      toast.error("Khong tai duoc files cua dataset");
      setFileItems([]);
    } finally {
      setFilesLoading(false);
    }
  };

  const triggerFileAction = (datasetId, mode) => {
    setPendingAction({ datasetId, mode });
    actionInputRef.current?.click();
  };

  const handleActionFilesSelected = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";

    if (!selectedFiles.length || !pendingAction.datasetId) return;

    const formData = new FormData();
    selectedFiles.forEach((f) => formData.append("files", f));

    setFileActionLoading(true);
    try {
      if (pendingAction.mode === "replace") {
        await replaceIndependentDatasetFiles(pendingAction.datasetId, formData);
        toast.success("Replace files thanh cong");
      } else {
        await uploadFilesToIndependentDataset(pendingAction.datasetId, formData);
        toast.success("Upload files thanh cong");
      }

      await loadDatasets();

      if (fileModalDataset && fileModalDataset.id === pendingAction.datasetId) {
        const refreshed = await fetchDatasetFiles(pendingAction.datasetId);
        setFileItems(refreshed || []);
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Loi xu ly files dataset";
      toast.error(msg);
    } finally {
      setFileActionLoading(false);
      setPendingAction({ datasetId: null, mode: "upload" });
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={actionInputRef}
        type="file"
        multiple
        accept=".zip,.jpg,.jpeg,.png,.gif,.bmp,.webp,.svg"
        className="hidden"
        onChange={handleActionFilesSelected}
      />

      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Datasets</p>
        <h1 className="text-3xl font-semibold text-slate-900">Quan ly dataset</h1>
        <p className="text-sm text-slate-600">
          Tao dataset doc lap, upload file, sau do attach vao project.
        </p>
      </div>

      <form
        onSubmit={handleCreateDataset}
        className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-semibold text-slate-900">Tao dataset moi</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Ten dataset</label>
            <input
              value={name}
              onChange={(e) => {
                const value = e.target.value;
                setName(value);
                if (createErrors.name) {
                  setCreateErrors((prev) => ({ ...prev, name: value.trim() ? "" : prev.name }));
                }
              }}
              className={`w-full rounded-xl border px-4 py-2 text-sm focus:ring-2 focus:outline-none ${
                createErrors.name
                  ? "border-rose-300 focus:ring-rose-300"
                  : "border-slate-200 focus:ring-emerald-400"
              }`}
              placeholder="VD: Traffic signs set v2"
            />
            {!!createErrors.name && (
              <p className="text-xs text-rose-600">{createErrors.name}</p>
            )}
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Upload file (zip hoac image)</label>
            <input
              type="file"
              multiple
              accept=".zip,.jpg,.jpeg,.png,.gif,.bmp,.webp,.svg"
              onChange={(e) => {
                const selectedFiles = Array.from(e.target.files || []);
                setFiles(selectedFiles);
                if (createErrors.files) {
                  setCreateErrors((prev) => ({
                    ...prev,
                    files: selectedFiles.length ? "" : prev.files,
                  }));
                }
              }}
              className={`w-full rounded-xl border px-4 py-2 text-sm bg-white ${
                createErrors.files ? "border-rose-300" : "border-slate-200"
              }`}
            />
            {!!createErrors.files && (
              <p className="text-xs text-rose-600">{createErrors.files}</p>
            )}
          </div>
        </div>
        <div className="text-xs text-slate-500">Da chon {files.length} file.</div>
        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
        >
          {uploading ? "Dang tao..." : "Tao dataset"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Danh sach dataset</h2>
          {loading && <span className="text-xs text-slate-600">Dang tai...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Ten</th>
                <th className="px-4 py-3 text-left">Trang thai</th>
                <th className="px-4 py-3 text-left">Thao tac</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datasets.map((d) => {
                const isIndependent = !(d.projectIds?.length);
                return (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-700">{d.id}</td>
                    <td className="px-4 py-3">
                      {editingId === d.id ? (
                        <div className="space-y-2">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                            placeholder="Ten dataset"
                          />
                          <input
                            value={editStorageUrl}
                            onChange={(e) => setEditStorageUrl(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                            placeholder="Storage URL"
                          />
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold text-slate-900">{d.name}</p>
                          <p className="text-xs text-slate-500">{d.storageUrl || "-"}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {d.projectIds?.length ? (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                          Attached ({d.projectIds.length})
                        </span>
                      ) : (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Independent
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editingId === d.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={saveEdit}
                            disabled={savingEdit}
                            className="rounded-lg border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                          >
                            {savingEdit ? "Dang luu..." : "Luu"}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Huy
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => startEdit(d)}
                            disabled={!isIndependent}
                            title={
                              !isIndependent
                                ? "Dataset dang gan vao project, khong the sua"
                                : ""
                            }
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-sky-200 hover:text-sky-700 disabled:opacity-40"
                          >
                            Sua
                          </button>

                          <button
                            onClick={() => openFileModal(d)}
                            className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                          >
                            Files
                          </button>

                          <button
                            onClick={() => triggerFileAction(d.id, "upload")}
                            disabled={!isIndependent || fileActionLoading}
                            className="rounded-lg border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                          >
                            Upload
                          </button>

                          <button
                            onClick={() => triggerFileAction(d.id, "replace")}
                            disabled={!isIndependent || fileActionLoading}
                            className="rounded-lg border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                          >
                            Replace
                          </button>

                          <button
                            onClick={() => handleDelete(d.id, d.name)}
                            disabled={!isIndependent || deletingId === d.id}
                            title={
                              !isIndependent
                                ? "Dataset dang gan vao project, khong the xoa"
                                : ""
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                          >
                            {deletingId === d.id ? "Dang xoa..." : "Xoa"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && !datasets.length && (
            <div className="px-6 py-8 text-center text-sm text-slate-500">Chua co dataset nao.</div>
          )}
        </div>
      </div>

      {fileModalDataset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl border border-slate-100 max-h-full overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Dataset: {fileModalDataset.name}</h3>
                <p className="text-xs text-slate-500">{fileItems.length} files</p>
              </div>
              <button
                onClick={() => setFileModalDataset(null)}
                className="text-slate-500 hover:text-slate-800 text-xl"
              >
                x
              </button>
            </div>

            <div className="p-6">
              {filesLoading && <p className="text-sm text-slate-600">Dang tai files...</p>}
              {!filesLoading && !fileItems.length && (
                <p className="text-sm text-slate-500">Dataset chua co files</p>
              )}

              {!filesLoading && !!fileItems.length && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {fileItems.map((it, idx) => (
                    <div
                      key={`${it.fileName || "file"}-${idx}`}
                      className="rounded-lg border border-slate-100 overflow-hidden"
                    >
                      <img
                        src={
                          it.fileUrl
                            ? `${fileOrigin}${it.fileUrl}`
                            : `${fileOrigin}/files/projects/independent/datasets/${fileModalDataset.id}/${encodeURIComponent(
                                it.fileName,
                              )}`
                        }
                        alt={it.fileName}
                        className="h-32 w-full object-cover bg-slate-100"
                      />
                      <div className="px-2 py-1 text-[11px] text-slate-600 truncate">{it.fileName}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerDatasetsPage;
