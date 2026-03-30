import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import useRealtimeRefresh from "../../../hooks/useRealtimeRefresh";
import {
  deleteProjectRequest,
  fetchProjectsRequest,
} from "../../../feature/project/projectSlice";
import ProjectWizardModal from "./components/ProjectWizardModal/ProjectWizardModal";
import {
  ProjectTableLoadingRows,
  SkeletonBlock,
} from "./components/ProjectFlowSkeletons";

const statusColors = {
  DRAFT: "bg-slate-50 text-slate-700 border-slate-200",
  ACTIVE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ARCHIVED: "bg-amber-50 text-amber-700 border-amber-200",
};

function ManagerProjectsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { projects, loading, error } = useSelector((state) => state.project);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    dispatch(fetchProjectsRequest());
  }, [dispatch]);

  useRealtimeRefresh({
    topics: ["/topic/projects/updates"],
    debounceMs: 700,
    onRefresh: () => {
      dispatch(fetchProjectsRequest());
    },
  });

  const filtered = useMemo(() => {
    if (statusFilter === "ALL") return projects || [];
    return (projects || []).filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    dispatch(
      deleteProjectRequest({
        projectId: projectToDelete.id,
        onSuccess: () => {
          toast.success("Project deleted successfully");
          setProjectToDelete(null);
          dispatch(fetchProjectsRequest());
          setDeleting(false);
        },
        onError: (message) => {
          toast.error(message || "Unable to delete project");
          setDeleting(false);
        },
      }),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Projects
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">Project Management</h1>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setWizardOpen(true)}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700"
          >
            Create New Project
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Status</span>
            <div className="flex gap-2">
              {loading && <SkeletonBlock className="h-4 w-24" />}
              {error && <span className="text-xs text-rose-700">Error: {error}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["ALL", "DRAFT", "ACTIVE", "ARCHIVED"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Project List</h2>
          <div className="flex items-center gap-2">
            {loading && <SkeletonBlock className="h-4 w-20" />}
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {filtered.length} projects
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Manager</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Created at</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && <ProjectTableLoadingRows rowCount={6} />}
              {!loading && error && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-rose-600">
                    Failed to load projects: {error}
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((p) => {
                  const isArchivedProject =
                    String(p?.status || "").trim().toUpperCase() === "ARCHIVED";
                  return (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-700">{p.managerName || "N/A"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        statusColors[p.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.status || "-"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.description || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {p.createdAt ? new Date(p.createdAt).toLocaleString() : "-"}
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button
                      onClick={() => navigate(`/manager/projects/${p.id}`)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                    >
                      Details
                    </button>
                    {!isArchivedProject && (
                      <button
                        onClick={() => setProjectToDelete(p)}
                        className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
                  );
                })}
            </tbody>
          </table>
          {!loading && !error && !filtered.length && (
            <div className="px-6 py-8 text-center text-slate-500 text-sm">No projects found.</div>
          )}
        </div>
      </div>

      <ProjectWizardModal open={wizardOpen} onClose={() => setWizardOpen(false)} />

      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-lg p-5">
            <h3 className="text-lg font-semibold text-slate-900">Confirm project deletion</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete project <span className="font-semibold">{projectToDelete.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setProjectToDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerProjectsPage;


