import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { baseURL } from "../../constant/common";
import {
  createIndependentDatasetRequest,
  deleteDatasetDataItemsRequest,
  deleteIndependentDatasetRequest,
  fetchAllDatasetsRequest,
  fetchDatasetFilesRequest,
  fetchProjectsRequest,
  replaceIndependentDatasetFilesRequest,
  updateIndependentDatasetRequest,
  uploadFilesToIndependentDatasetRequest,
} from "../../feature/project/projectSlice";
import {
  DatasetFilesLoadingSkeleton,
  DatasetTableLoadingRows,
  SkeletonBlock,
} from "./components/ManagerFlowSkeletons";

const FILES_PER_PAGE = 20;
const DATASETS_PER_PAGE = 10;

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

function ManagerDatasetsPage() {
  const dispatch = useDispatch();
  const { datasets, loading, error, fileItems, filesLoading, filesError } =
    useSelector((state) => state.project.managerDatasets);
  const projects = useSelector((state) => state.project.projects || []);

  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [files, setFiles] = useState([]);
  const [createErrors, setCreateErrors] = useState({ name: "", files: "" });
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [attachedProjectsTarget, setAttachedProjectsTarget] = useState(null);

  const [fileModalDataset, setFileModalDataset] = useState(null);
  const [fileActionLoading, setFileActionLoading] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState(null);
  const [deleteFileTarget, setDeleteFileTarget] = useState(null);
  const [filePage, setFilePage] = useState(1);
  const [brokenFileKeys, setBrokenFileKeys] = useState({});

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("id_desc");
  const [datasetPage, setDatasetPage] = useState(1);

  const actionInputRef = useRef(null);
  const createFileInputRef = useRef(null);
  const [pendingAction, setPendingAction] = useState({
    datasetId: null,
    mode: "upload",
  });

  const fileOrigin = baseURL.replace(/\/api$/, "");
  const resolveImageSrc = (fileUrl, fallbackPath) => {
    if (!fileUrl) return fallbackPath;
    if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
    return `${fileOrigin}${fileUrl}`;
  };

  const projectNameMap = useMemo(
    () =>
      new Map(
        projects.map((project) => [
          String(project.id),
          project.name || `Project #${project.id}`,
        ])
      ),
    [projects]
  );

  useEffect(() => {
    dispatch(
      fetchAllDatasetsRequest({
        onError: () => toast.error("Failed to load dataset list."),
      })
    );
    dispatch(fetchProjectsRequest());
  }, [dispatch]);

  const filteredDatasets = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    const filtered = (datasets || []).filter((dataset) => {
      const attached = (dataset.projectIds || []).length > 0;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ATTACHED" && attached) ||
        (statusFilter === "AVAILABLE" && !attached);
      if (!matchesStatus) return false;
      if (!keyword) return true;
      return (dataset.name || "").toLowerCase().includes(keyword);
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const attachedA = (a.projectIds || []).length;
      const attachedB = (b.projectIds || []).length;
      if (sortBy === "id_asc") return a.id - b.id;
      if (sortBy === "id_desc") return b.id - a.id;
      if (sortBy === "name_asc")
        return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "name_desc")
        return (b.name || "").localeCompare(a.name || "");
      if (sortBy === "attached_desc") return attachedB - attachedA;
      return 0;
    });
    return sorted;
  }, [datasets, searchTerm, sortBy, statusFilter]);

  const totalDatasetPages = Math.max(
    1,
    Math.ceil(filteredDatasets.length / DATASETS_PER_PAGE)
  );
  const currentDatasetPage = Math.min(datasetPage, totalDatasetPages);
  const datasetStartIndex = (currentDatasetPage - 1) * DATASETS_PER_PAGE;
  const pagedDatasets = filteredDatasets.slice(
    datasetStartIndex,
    datasetStartIndex + DATASETS_PER_PAGE
  );

  const fileTotalPages = Math.max(
    1,
    Math.ceil(fileItems.length / FILES_PER_PAGE)
  );
  const currentFilePage = Math.min(filePage, fileTotalPages);
  const fileStartIndex = (currentFilePage - 1) * FILES_PER_PAGE;
  const pagedFileItems = fileItems.slice(
    fileStartIndex,
    fileStartIndex + FILES_PER_PAGE
  );

  const validateCreateDataset = () => {
    const nextErrors = { name: "", files: "" };
    if (!name.trim()) nextErrors.name = "Dataset name is required.";
    if (!files.length) nextErrors.files = "Please select at least one file.";
    setCreateErrors(nextErrors);
    return !nextErrors.name && !nextErrors.files;
  };

  const resetCreateDatasetForm = () => {
    setName("");
    setFiles([]);
    setCreateErrors({ name: "", files: "" });
    if (createFileInputRef.current) {
      createFileInputRef.current.value = "";
    }
  };

  const handleCreateDataset = (e) => {
    e.preventDefault();
    if (!validateCreateDataset()) {
      toast.error("Please check required fields.");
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
          toast.success("Dataset created successfully.");
          resetCreateDatasetForm();
          setUploading(false);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to create dataset.");
          setUploading(false);
        },
      })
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

  const saveEdit = () => {
    if (!editingId) return;
    if (!editName.trim()) {
      toast.error("Dataset name is required.");
      return;
    }
    setSavingEdit(true);
    dispatch(
      updateIndependentDatasetRequest({
        datasetId: editingId,
        payload: { name: editName.trim() },
        onSuccess: () => {
          toast.success("Dataset updated successfully.");
          cancelEdit();
          setSavingEdit(false);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to update dataset.");
          setSavingEdit(false);
        },
      })
    );
  };

  const confirmDeleteDataset = () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    dispatch(
      deleteIndependentDatasetRequest({
        datasetId: deleteTarget.id,
        onSuccess: () => {
          toast.success("Dataset deleted successfully.");
          setDeletingId(null);
          setDeleteTarget(null);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to delete dataset.");
          setDeletingId(null);
        },
      })
    );
  };

  const openFileModal = (dataset) => {
    setFileModalDataset(dataset);
    setFilePage(1);
    setBrokenFileKeys({});
    setDeleteFileTarget(null);
    dispatch(
      fetchDatasetFilesRequest({
        datasetId: dataset.id,
        onError: () => toast.error("Failed to load dataset files."),
      })
    );
  };

  const triggerFileAction = (datasetId, mode) => {
    setPendingAction({ datasetId, mode });
    actionInputRef.current?.click();
  };

  const openAttachedProjectsModal = (datasetName, attachedProjectNames) => {
    if (!attachedProjectNames.length) return;
    setAttachedProjectsTarget({
      datasetName,
      attachedProjectNames,
    });
  };

  const handleActionFilesSelected = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selectedFiles.length || !pendingAction.datasetId) return;

    const formData = new FormData();
    selectedFiles.forEach((file) => formData.append("files", file));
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
              ? "Files replaced successfully."
              : "Files uploaded successfully."
          );
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
        onError: (msg) => {
          toast.error(msg || "Failed to process files.");
          setFileActionLoading(false);
          setPendingAction({ datasetId: null, mode: "upload" });
        },
      })
    );
  };

  const confirmDeleteFile = () => {
    if (!fileModalDataset?.id || !deleteFileTarget?.id) return;
    setDeletingFileId(deleteFileTarget.id);
    dispatch(
      deleteDatasetDataItemsRequest({
        datasetId: fileModalDataset.id,
        dataItemIds: [deleteFileTarget.id],
        onSuccess: (response) => {
          toast.success(response?.message || "File deleted successfully.");
          setDeletingFileId(null);
          setDeleteFileTarget(null);
        },
        onError: (msg) => {
          toast.error(msg || "Failed to delete file.");
          setDeletingFileId(null);
        },
      })
    );
  };

  return (
    <div className="space-y-6">
      <input
        ref={actionInputRef}
        type="file"
        multiple
        accept=".zip,.jpg,.jpeg,.png,.gif,.bmp,.webp,.svg,.avif"
        className="hidden"
        onChange={handleActionFilesSelected}
      />

      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
          Datasets
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">
          Dataset Management
        </h1>
        <p className="text-sm text-slate-600">
          Create datasets, upload files, and attach them to projects.
        </p>
      </div>

      <form
        onSubmit={handleCreateDataset}
        className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-900">Create Dataset</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">
              Dataset name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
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
            <label className="text-sm font-medium text-slate-700">
              Upload files (zip or images)
            </label>
            <input
              ref={createFileInputRef}
              type="file"
              multiple
              accept=".zip"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className={`w-full rounded-xl border px-4 py-2 text-sm ${
                createErrors.files ? "border-rose-300" : "border-slate-200"
              }`}
            />
            {!!createErrors.files && (
              <p className="text-xs text-rose-600">{createErrors.files}</p>
            )}
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Selected {files.length} file(s).
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {uploading ? "Creating..." : "Create Dataset"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by dataset name"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none md:col-span-2"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="ATTACHED">Attached</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
          >
            <option value="id_desc">ID (newest first)</option>
            <option value="id_asc">ID (oldest first)</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="name_desc">Name (Z-A)</option>
            <option value="attached_desc">Attach count (high to low)</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Dataset List</h2>
          <div className="flex items-center gap-3">
            {loading ? (
              <>
                <SkeletonBlock className="h-4 w-20" />
                <SkeletonBlock className="h-4 w-24" />
              </>
            ) : (
              <span className="text-xs text-slate-500">
                Showing {pagedDatasets.length} / {filteredDatasets.length}
              </span>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Attached Projects</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && <DatasetTableLoadingRows rowCount={6} />}
              {!loading && error && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-rose-600"
                  >
                    Failed to load datasets: {error}
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                pagedDatasets.map((dataset) => {
                  const attachedIds = dataset.projectIds || [];
                  const attachedNames = attachedIds.map(
                    (id) => projectNameMap.get(String(id)) || "Unknown project"
                  );
                  const isAttached = attachedIds.length > 0;
                  return (
                    <tr key={dataset.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-700">{dataset.id}</td>
                      <td className="px-4 py-3">
                        {editingId === dataset.id ? (
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                            placeholder="Dataset name"
                          />
                        ) : (
                          <div>
                            <p className="font-semibold text-slate-900">
                              {dataset.name}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isAttached ? (
                          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                            Attached
                          </span>
                        ) : (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Available
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isAttached ? (
                          <div className="text-xs text-slate-600">
                            <p className="font-medium text-slate-700">
                              {attachedNames[0]}
                            </p>
                            {attachedNames.length > 1 && (
                              <p>+{attachedNames.length - 1} more project(s)</p>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openAttachedProjectsModal(
                                  dataset.name || "Unnamed dataset",
                                  attachedNames
                                )
                              }
                              className="mt-1 font-semibold text-indigo-700 hover:underline"
                            >
                              View attached list
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Not attached
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {editingId === dataset.id ? (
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
                              onClick={() => startEdit(dataset)}
                              disabled={isAttached}
                              title={
                                isAttached
                                  ? "Attached datasets cannot be renamed here."
                                  : ""
                              }
                              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-sky-200 hover:text-sky-700 disabled:opacity-40"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => openFileModal(dataset)}
                              className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                            >
                              Files
                            </button>
                            <button
                              onClick={() =>
                                triggerFileAction(dataset.id, "upload")
                              }
                              disabled={isAttached || fileActionLoading}
                              title={
                                isAttached
                                  ? "Attached datasets cannot upload files here."
                                  : ""
                              }
                              className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
                            >
                              Upload
                            </button>
                            <button
                              onClick={() => setReplaceTarget(dataset)}
                              disabled={isAttached || fileActionLoading}
                              title={
                                isAttached
                                  ? "Attached datasets cannot replace files here."
                                  : ""
                              }
                              className="rounded-lg border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                            >
                              Replace
                            </button>
                            <button
                              onClick={() =>
                                setDeleteTarget({
                                  id: dataset.id,
                                  name: dataset.name,
                                })
                              }
                              disabled={isAttached || deletingId === dataset.id}
                              title={
                                isAttached
                                  ? "Attached datasets cannot be deleted here."
                                  : ""
                              }
                              className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                            >
                              {deletingId === dataset.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {!loading && !error && !pagedDatasets.length && (
            <div className="px-6 py-8 text-center text-sm text-slate-500">
              No datasets found.
            </div>
          )}
        </div>
        {!loading && !error && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3">
            <p className="text-xs text-slate-500">
              Page {currentDatasetPage}/{totalDatasetPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDatasetPage((page) => Math.max(page - 1, 1))}
                disabled={currentDatasetPage === 1}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setDatasetPage((page) =>
                    Math.min(page + 1, totalDatasetPages)
                  )
                }
                disabled={currentDatasetPage === totalDatasetPages}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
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
                onClick={() => !deletingId && setDeleteTarget(null)}
                disabled={!!deletingId}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteDataset}
                disabled={!!deletingId}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {deletingId === deleteTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {replaceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Replace dataset files?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              This will replace all existing files in{" "}
              <span className="font-semibold">{replaceTarget.name}</span>.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setReplaceTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  triggerFileAction(replaceTarget.id, "replace");
                  setReplaceTarget(null);
                }}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {attachedProjectsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Attached Projects
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Dataset:{" "}
                  <span className="font-semibold">
                    {attachedProjectsTarget.datasetName}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedProjectsTarget(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
              {attachedProjectsTarget.attachedProjectNames.map(
                (projectName, index) => (
                  <li
                    key={`${projectName}-${index}`}
                    className="rounded-lg bg-slate-50 px-3 py-2"
                  >
                    {projectName}
                  </li>
                )
              )}
            </ul>
          </div>
        </div>
      )}

      {fileModalDataset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="max-h-full w-full max-w-5xl overflow-auto rounded-2xl border border-slate-100 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Dataset: {fileModalDataset.name}
                </h3>
                <div className="text-xs text-slate-500">
                  {filesLoading ? (
                    <SkeletonBlock className="h-3 w-20" />
                  ) : (
                    `${fileItems.length} files`
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setFileModalDataset(null);
                  setFilePage(1);
                  setBrokenFileKeys({});
                  setDeleteFileTarget(null);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="p-6">
              {!!(fileModalDataset.projectIds || []).length && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  This dataset is attached to project(s). File deletion is only
                  available for independent datasets here.
                </div>
              )}
              {filesLoading && <DatasetFilesLoadingSkeleton itemCount={12} />}
              {!filesLoading && filesError && (
                <p className="text-sm text-rose-600">{filesError}</p>
              )}
              {!filesLoading && !filesError && !fileItems.length && (
                <p className="text-sm text-slate-500">
                  Dataset has no files yet.
                </p>
              )}
              {!filesLoading && !filesError && !!fileItems.length && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {pagedFileItems.map((item, idx) => {
                      const key = `${item.fileName || "file"}-${
                        fileStartIndex + idx
                      }`;
                      const fallbackPath = `${fileOrigin}/files/projects/independent/datasets/${
                        fileModalDataset.id
                      }/${encodeURIComponent(item.fileName)}`;
                      const previewUrl = resolveImageSrc(
                        item.fileUrl,
                        fallbackPath
                      );
                      const canPreview =
                        isImageFile(item.fileName, item.fileUrl) &&
                        !brokenFileKeys[key];
                      const canDelete =
                        !!item.id &&
                        !deletingFileId &&
                        !(fileModalDataset.projectIds || []).length;
                      return (
                        <div
                          key={key}
                          className="overflow-hidden rounded-lg border border-slate-100"
                        >
                          {canPreview ? (
                            <img
                              src={previewUrl}
                              alt={item.fileName}
                              className="h-32 w-full object-cover bg-slate-100"
                              onError={() =>
                                setBrokenFileKeys((prev) => ({
                                  ...prev,
                                  [key]: true,
                                }))
                              }
                            />
                          ) : (
                            <div className="flex h-32 w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
                              FILE
                            </div>
                          )}
                          <div className="space-y-2 px-2 py-2">
                            <div className="truncate text-[11px] text-slate-600">
                              {item.fileName}
                            </div>
                            <button
                              type="button"
                              onClick={() => setDeleteFileTarget(item)}
                              disabled={!canDelete}
                              title={
                                item.id
                                  ? (fileModalDataset.projectIds || []).length
                                    ? "Attached datasets cannot delete files here."
                                    : ""
                                  : "This file cannot be deleted because it has no data item id."
                              }
                              className="w-full rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {deletingFileId === item.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <p className="text-xs text-slate-600">
                      Showing {fileItems.length === 0 ? 0 : fileStartIndex + 1}-
                      {Math.min(
                        fileStartIndex + FILES_PER_PAGE,
                        fileItems.length
                      )}{" "}
                      of {fileItems.length} files
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          setFilePage((page) => Math.max(page - 1, 1))
                        }
                        disabled={currentFilePage === 1}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <span className="text-xs text-slate-600">
                        Page {currentFilePage}/{fileTotalPages}
                      </span>
                      <button
                        onClick={() =>
                          setFilePage((page) =>
                            Math.min(page + 1, fileTotalPages)
                          )
                        }
                        disabled={currentFilePage === fileTotalPages}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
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

      {deleteFileTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Confirm file deletion
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Delete{" "}
              <span className="font-semibold">{deleteFileTarget.fileName}</span>{" "}
              from this dataset?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => !deletingFileId && setDeleteFileTarget(null)}
                disabled={!!deletingFileId}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteFile}
                disabled={!!deletingFileId}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {deletingFileId === deleteFileTarget.id
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerDatasetsPage;
