import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import DOMPurify from "dompurify";
import {
  deleteProject,
  fetchDatasetsByProject,
  fetchGuidelinesByProject,
  fetchLabelSchemasByProject,
  fetchLabelsBySchema,
  fetchProjectById,
} from "../../../feature/project/projectAPI";
import DatasetDetails from "./components/DatasetDetails";

const statusColors = {
  DRAFT: "bg-slate-50 text-slate-700 border-slate-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ARCHIVED: "bg-amber-50 text-amber-700 border-amber-200",
};

function ManagerProjectsDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [schemas, setSchemas] = useState([]);
  const [labelsMap, setLabelsMap] = useState({});
  const [guidelines, setGuidelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [selectedGuideline, setSelectedGuideline] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProjectData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [proj, ds, sc, gl] = await Promise.all([
        fetchProjectById(projectId),
        fetchDatasetsByProject(projectId),
        fetchLabelSchemasByProject(projectId),
        fetchGuidelinesByProject(projectId),
      ]);
      setProject(proj);
      setDatasets(ds || []);
      setSchemas(sc || []);
      setGuidelines(gl || []);

      if (sc?.length) {
        const labelCalls = sc.map(async (schema) => ({
          schemaId: schema.id,
          labels: await fetchLabelsBySchema(schema.id),
        }));
        const results = await Promise.all(labelCalls);
        const map = {};
        results.forEach((r) => {
          map[r.schemaId] = r.labels || [];
        });
        setLabelsMap(map);
      } else {
        setLabelsMap({});
      }
    } catch {
      setError("Khong tai duoc thong tin du an");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  const formatDate = (d) => (d ? new Date(d).toLocaleString() : "-");

  const handleDeleteProject = async () => {
    setDeleting(true);
    try {
      await deleteProject(projectId);
      toast.success("Xoa du an thanh cong");
      navigate("/manager/projects", { replace: true });
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Khong the xoa du an";
      toast.error(message);
    } finally {
      setDeleting(false);
      setOpenDeleteModal(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Project Detail</p>
          <h1 className="text-3xl font-semibold text-slate-900">{project?.name || "Dang tai..."}</h1>
          <p className="text-sm text-slate-600">{project?.description || "-"}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setOpenDeleteModal(true)}
            className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
          >
            Xoa du an
          </button>
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
          >
            {"<- Quay lai"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          Dang tai du lieu...
        </div>
      )}

      {!loading && project && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Thong tin chung</h4>
              <div className="space-y-1 text-sm text-slate-700">
                <div>
                  <span className="font-semibold">Trang thai: </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusColors[project.status] || "bg-slate-50 text-slate-700 border-slate-200"}`}
                  >
                    {project.status}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">Quan ly: </span>
                  {project.managerName || "-"}
                </div>
                <div>
                  <span className="font-semibold">Thoi gian: </span>
                  {formatDate(project.startDate)} - {formatDate(project.endDate)}
                </div>
                <div>
                  <span className="font-semibold">Tao luc: </span>
                  {formatDate(project.createdAt)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Thanh vien</h4>
              <div className="space-y-2 text-sm text-slate-700">
                {project.members?.length ? (
                  project.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                    >
                      <div>
                        <div className="font-semibold">{m.userName || m.username || `User #${m.userId}`}</div>
                        <div className="text-xs text-slate-500">ID: {m.userId}</div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {m.role}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chua co thanh vien</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Guidelines</h4>
              <div className="space-y-2 text-sm text-slate-700">
                {guidelines.length ? (
                  guidelines.map((g) => (
                    <div key={g.id} className="border border-slate-100 rounded-lg px-3 py-2">
                      <div className="font-semibold">{g.title}</div>
                      <div
                        className="text-xs text-slate-600 mt-1 line-clamp-3"
                        dangerouslySetInnerHTML={{
                          __html: DOMPurify.sanitize(g.contentMarkdown || "-"),
                        }}
                      />
                      <button
                        onClick={() => setSelectedGuideline(g)}
                        className="mt-2 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Xem toan bo
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chua co guideline</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800">Label Schemas & Labels</h4>
                <span className="text-xs text-slate-500">{schemas.length} schema</span>
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                {schemas.length ? (
                  schemas.map((s) => (
                    <div key={s.id} className="rounded-lg border border-slate-100 px-3 py-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold">{s.schemaName}</div>
                          <div className="text-xs text-slate-500">{s.annotationType}</div>
                        </div>
                        <span className="text-[11px] text-slate-500">{labelsMap[s.id]?.length || 0} labels</span>
                      </div>
                      {labelsMap[s.id]?.length ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {labelsMap[s.id].map((l) => (
                            <span
                              key={l.id}
                              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold"
                            >
                              {l.labelName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 mt-1">Chua co label</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chua co label schema</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800">Datasets</h4>
                <span className="text-xs text-slate-500">{datasets.length} dataset</span>
              </div>
              <div className="space-y-3 text-sm text-slate-700">
                {datasets.length ? (
                  datasets.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-lg border border-slate-100 px-3 py-2 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold">{d.name}</div>
                        <div className="text-xs text-slate-500">{d.itemCount ?? 0} items</div>
                      </div>
                      <button
                        onClick={() => setSelectedDataset(d)}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Xem chi tiet
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chua co dataset</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {selectedDataset && (
        <DatasetDetails
          projectId={projectId}
          dataset={selectedDataset}
          onClose={() => setSelectedDataset(null)}
        />
      )}

      {selectedGuideline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {selectedGuideline.title || "Guideline"}
              </h3>
              <button
                onClick={() => setSelectedGuideline(null)}
                className="text-sm font-semibold text-slate-600 hover:text-slate-800"
              >
                Dong
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
              <div
                className="prose prose-sm max-w-none text-slate-700"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(selectedGuideline.contentMarkdown || "-"),
                }}
              />
            </div>
            <div className="flex justify-end border-t border-slate-100 px-5 py-3">
              <button
                onClick={() => setSelectedGuideline(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Dong
              </button>
            </div>
          </div>
        </div>
      )}

      {openDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-lg p-5">
            <h3 className="text-lg font-semibold text-slate-900">Xac nhan xoa du an</h3>
            <p className="mt-2 text-sm text-slate-600">
              Ban co chac chan muon xoa du an <span className="font-semibold">{project?.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setOpenDeleteModal(false)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Huy
              </button>
              <button
                onClick={handleDeleteProject}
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

export default ManagerProjectsDetailPage;
