import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  deleteProjectRequest,
  fetchProjectsRequest,
} from "../../../feature/project/projectSlice";
import ProjectWizardModal from "./components/ProjectWizardModal/ProjectWizardModal";

const statusColors = {
  DRAFT: "bg-slate-50 text-slate-700 border-slate-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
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
          toast.success("Xoa du an thanh cong");
          setProjectToDelete(null);
          dispatch(fetchProjectsRequest());
          setDeleting(false);
        },
        onError: (message) => {
          toast.error(message || "Khong the xoa du an");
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
          <h1 className="text-3xl font-semibold text-slate-900">Quan ly du an</h1>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setWizardOpen(true)}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700"
          >
            Tao du an moi
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Trang thai</span>
            <div className="flex gap-2">
              {loading && (
                <span className="text-xs text-emerald-700">Dang tai du lieu...</span>
              )}
              {error && <span className="text-xs text-rose-700">Loi: {error}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["ALL", "DRAFT", "ACTIVE", "ARCHIVED"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-emerald-600 text-white shadow-sm"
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
          <h2 className="text-lg font-semibold text-slate-900">Danh sach du an</h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {filtered.length} du an
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Ten</th>
                <th className="px-4 py-3 text-left">Quan ly</th>
                <th className="px-4 py-3 text-left">Trang thai</th>
                <th className="px-4 py-3 text-left">Mo ta</th>
                <th className="px-4 py-3 text-left">Tao luc</th>
                <th className="px-4 py-3 text-left">Thao tac</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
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
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
                    >
                      Chi tiet
                    </button>
                    <button
                      onClick={() => setProjectToDelete(p)}
                      className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Xoa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="px-6 py-8 text-center text-slate-500 text-sm">Khong co du an nao.</div>
          )}
        </div>
      </div>

      <ProjectWizardModal open={wizardOpen} onClose={() => setWizardOpen(false)} />

      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-lg p-5">
            <h3 className="text-lg font-semibold text-slate-900">Xac nhan xoa du an</h3>
            <p className="mt-2 text-sm text-slate-600">
              Ban co chac chan muon xoa du an <span className="font-semibold">{projectToDelete.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setProjectToDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Huy
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? "Dang xoa..." : "Xoa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerProjectsPage;
