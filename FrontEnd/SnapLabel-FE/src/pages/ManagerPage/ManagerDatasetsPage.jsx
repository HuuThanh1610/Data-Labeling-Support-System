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

const FILES_PER_PAGE = 20;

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
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [fileModalDataset, setFileModalDataset] = useState(null);
  const [fileActionLoading, setFileActionLoading] = useState(false);
  const [filePage, setFilePage] = useState(1);

  const actionInputRef = useRef(null);
  const [pendingAction, setPendingAction] = useState({ datasetId: null, mode: "upload" });

  const fileOrigin = baseURL.replace(/\/api$/, "");
  const resolveImageSrc = (fileUrl, fallbackPath) => {
    if (!fileUrl) return fallbackPath;
    if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
    return `${fileOrigin}${fileUrl}`;
  };

  useEffect(() => {
    dispatch(
      fetchAllDatasetsRequest({
        onError: () => toast.error("Failed to load dataset list"),
      }),
    );
  }, [dispatch]);

  const validateCreateDataset = () => {
    const nextErrors = { name: "", files: "" };

    if (!name.trim()) {
      nextErrors.name = "Dataset name is required";
    }
    if (!files.length) {
      nextErrors.files = "Please select at least 1 file";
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
      toast.error(errors.name || errors.files || "Please check the form");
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
          toast.success("Dataset created successfully");
          setName("");
          setFiles([]);
          setCreateErrors({ name: "", files: "" });
          setUploading(false);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to create dataset");
          setUploading(false);
        },
      }),
    );
  };

  const startEdit = (dataset) => {
    setEditingId(dataset.id);
    setEditName(dataset.name || "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const saveEdit = async () => {
    if (!editingId) return;
    if (!editName.trim()) {
      toast.error("Dataset name is required");
      return;
    }

    setSavingEdit(true);
    dispatch(
      updateIndependentDatasetRequest({
        datasetId: editingId,
        payload: {
          name: editName.trim(),
        },
        onSuccess: () => {
          toast.success("Dataset updated successfully");
          cancelEdit();
          setSavingEdit(false);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to update dataset");
          setSavingEdit(false);
        },
      }),
    );
  };

  const openDeleteModal = (datasetId, datasetName) => {
    setDeleteTarget({ id: datasetId, name: datasetName });
  };

  const closeDeleteModal = () => {
    if (deletingId) return;
    setDeleteTarget(null);
  };

  const confirmDeleteDataset = () => {
    if (!deleteTarget) return;
    const { id: datasetId } = deleteTarget;
    setDeletingId(datasetId);
    dispatch(
      deleteIndependentDatasetRequest({
        datasetId,
        onSuccess: () => {
          toast.success("Dataset deleted successfully");
          setDeletingId(null);
          setDeleteTarget(null);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to delete dataset");
          setDeletingId(null);
        },
      }),
    );
  };

  const openFileModal = (dataset) => {
    setFileModalDataset(dataset);
    setFilePage(1);
    dispatch(
      fetchDatasetFilesRequest({
        datasetId: dataset.id,
        onError: () => toast.error("Failed to load dataset files"),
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
              ? "Files replaced successfully"
              : "Files uploaded successfully",
          );
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
        onError: (msg) => {
          toast.error(msg || "Failed to process dataset files");
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
      }),
    );
  };

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(fileItems.length / FILES_PER_PAGE));
    if (filePage > totalPages) {
      setFilePage(totalPages);
    }
  }, [fileItems.length, filePage]);

  const fileTotalPages = Math.max(1, Math.ceil(fileItems.length / FILES_PER_PAGE));
  const fileStartIndex = (filePage - 1) * FILES_PER_PAGE;
  const pagedFileItems = fileItems.slice(
    fileStartIndex,
    fileStartIndex + FILES_PER_PAGE,
  );
  const fromItem = fileItems.length === 0 ? 0 : fileStartIndex + 1;
  const toItem = Math.min(fileStartIndex + FILES_PER_PAGE, fileItems.length);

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
        <h1 className="text-3xl font-semibold text-slate-900">Dataset Management</h1>
        <p className="text-sm text-slate-600">
          Create independent datasets, upload files, then attach to projects.
        </p>
      </div>

      <form
        onSubmit={handleCreateDataset}
        className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-semibold text-slate-900">Create New Dataset</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Dataset Name</label>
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
                  : "border-slate-200 focus:ring-indigo-400"
              }`}
              placeholder="Example: Traffic signs set v2"
            />
            {!!createErrors.name && (
              <p className="text-xs text-rose-600">{createErrors.name}</p>
            )}
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Upload files (zip or images)</label>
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
        <div className="text-xs text-slate-500">Selected {files.length} file(s).</div>
        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
        >
          {uploading ? "Creating..." : "Create Dataset"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Dataset List</h2>
          {loading && <span className="text-xs text-slate-600">Loading...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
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
                            placeholder="Dataset Name"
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
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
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
                            className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                          >
                            {savingEdit ? "Saving..." : "Save"}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => startEdit(d)}
                            disabled={!isIndependent}
                            title={
                              !isIndependent
                                ? "Dataset is attached to a project and cannot be edited"
                                : ""
                            }
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-sky-200 hover:text-sky-700 disabled:opacity-40"
                          >
                            Edit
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
                            className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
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
                            onClick={() => openDeleteModal(d.id, d.name)}
                            disabled={!isIndependent || deletingId === d.id}
                            title={
                              !isIndependent
                                ? "Dataset is attached to a project and cannot be deleted"
                                : ""
                            }
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                          >
                            {deletingId === d.id ? "Deleting..." : "Delete"}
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
            <div className="px-6 py-8 text-center text-sm text-slate-500">No datasets yet.</div>
          )}
        </div>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Confirm dataset deletion
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete dataset{" "}
              <span className="font-semibold">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={closeDeleteModal}
                disabled={!!deletingId}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteDataset}
                disabled={!!deletingId}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingId === deleteTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {fileModalDataset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl border border-slate-100 max-h-full overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Dataset: {fileModalDataset.name}</h3>
                <p className="text-xs text-slate-500">{fileItems.length} files</p>
              </div>
              <button
                onClick={() => {
                  setFileModalDataset(null);
                  setFilePage(1);
                }}
                className="text-slate-500 hover:text-slate-800 text-xl"
              >
                x
              </button>
            </div>

            <div className="p-6">
              {filesLoading && <p className="text-sm text-slate-600">Loading files...</p>}
              {!filesLoading && !fileItems.length && (
                <p className="text-sm text-slate-500">Dataset has no files yet</p>
              )}

              {!filesLoading && !!fileItems.length && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {pagedFileItems.map((it, idx) => (
                      <div
                        key={`${it.fileName || "file"}-${fileStartIndex + idx}`}
                        className="rounded-lg border border-slate-100 overflow-hidden"
                      >
                        <img
                          src={resolveImageSrc(
                            it.fileUrl,
                            `${fileOrigin}/files/projects/independent/datasets/${fileModalDataset.id}/${encodeURIComponent(
                              it.fileName,
                            )}`,
                          )}
                          alt={it.fileName}
                          className="h-32 w-full object-cover bg-slate-100"
                        />
                        <div className="px-2 py-1 text-[11px] text-slate-600 truncate">{it.fileName}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-600">
                      Showing {fromItem}-{toItem} of {fileItems.length} files
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setFilePage((page) => Math.max(page - 1, 1))}
                        disabled={filePage === 1}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <span className="text-xs text-slate-600">
                        Page {filePage}/{fileTotalPages}
                      </span>
                      <button
                        onClick={() =>
                          setFilePage((page) => Math.min(page + 1, fileTotalPages))
                        }
                        disabled={filePage === fileTotalPages}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerDatasetsPage;


