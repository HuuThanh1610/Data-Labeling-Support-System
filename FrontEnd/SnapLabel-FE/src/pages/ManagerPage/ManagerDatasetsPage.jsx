import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { baseURL } from "../../constant/common";
import {
  createIndependentDatasetRequest,
  deleteIndependentDatasetRequest,
  fetchAllDatasetsRequest,
  fetchDatasetFilesRequest,
  replaceIndependentDatasetFilesRequest,
  updateIndependentDatasetRequest,
  uploadFilesToIndependentDatasetRequest,
} from "../../feature/project/projectSlice";

function ManagerDatasetsPage() {
  const dispatch = useDispatch();
  const { datasets, loading, fileItems, filesLoading } = useSelector(
    (state) => state.project.managerDatasets,
  );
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
  const [fileActionLoading, setFileActionLoading] = useState(false);

  const actionInputRef = useRef(null);
  const [pendingAction, setPendingAction] = useState({ datasetId: null, mode: "upload" });

  const fileOrigin = baseURL.replace(/\/api$/, "");

  useEffect(() => {
    dispatch(
      fetchAllDatasetsRequest({
        onError: () => toast.error("Khong tai duoc danh sach dataset"),
      }),
    );
  }, [dispatch]);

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
    dispatch(
      createIndependentDatasetRequest({
        formData,
        onSuccess: () => {
          toast.success("Tao dataset thanh cong");
          setName("");
          setFiles([]);
          setCreateErrors({ name: "", files: "" });
          setUploading(false);
        },
        onError: (msg) => {
          toast.error(msg || "Loi tao dataset");
          setUploading(false);
        },
      }),
    );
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
    dispatch(
      updateIndependentDatasetRequest({
        datasetId: editingId,
        payload: {
          name: editName.trim(),
          storageUrl: editStorageUrl.trim() || null,
        },
        onSuccess: () => {
          toast.success("Cap nhat dataset thanh cong");
          cancelEdit();
          setSavingEdit(false);
        },
        onError: (msg) => {
          toast.error(msg || "Loi cap nhat dataset");
          setSavingEdit(false);
        },
      }),
    );
  };

  const handleDelete = async (datasetId, datasetName) => {
    const ok = window.confirm(`Xoa dataset "${datasetName}"?`);
    if (!ok) return;

    setDeletingId(datasetId);
    dispatch(
      deleteIndependentDatasetRequest({
        datasetId,
        onSuccess: () => {
          toast.success("Xoa dataset thanh cong");
          setDeletingId(null);
        },
        onError: (msg) => {
          toast.error(msg || "Loi xoa dataset");
          setDeletingId(null);
        },
      }),
    );
  };

  const openFileModal = (dataset) => {
    setFileModalDataset(dataset);
    dispatch(
      fetchDatasetFilesRequest({
        datasetId: dataset.id,
        onError: () => toast.error("Khong tai duoc files cua dataset"),
      }),
    );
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
    const actionCreator =
      pendingAction.mode === "replace"
        ? replaceIndependentDatasetFilesRequest
        : uploadFilesToIndependentDatasetRequest;

    dispatch(
      actionCreator({
        datasetId: pendingAction.datasetId,
        formData,
        onSuccess: () => {
          toast.success(
            pendingAction.mode === "replace"
              ? "Replace files thanh cong"
              : "Upload files thanh cong",
          );
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
        onError: (msg) => {
          toast.error(msg || "Loi xu ly files dataset");
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
      }),
    );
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
