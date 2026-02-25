import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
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

  useEffect(() => {
    const load = async () => {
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
      } catch (e) {
        setError("Không tải được thông tin dự án");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId]);

  const formatDate = (d) => (d ? new Date(d).toLocaleString() : "—");
  const fileOrigin = undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Project Detail
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            {project?.name || "Đang tải..."}
          </h1>
          <p className="text-sm text-slate-600">
            {project?.description || "—"}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
          >
            ← Quay lại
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
          Đang tải dữ liệu...
        </div>
      )}

      {!loading && project && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">
                Thông tin chung
              </h4>
              <div className="space-y-1 text-sm text-slate-700">
                <div>
                  <span className="font-semibold">Trạng thái: </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusColors[project.status] || "bg-slate-50 text-slate-700 border-slate-200"}`}
                  >
                    {project.status}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">Quản lý: </span>
                  {project.managerName || "—"}
                </div>
                <div>
                  <span className="font-semibold">Thời gian: </span>
                  {formatDate(project.startDate)} -{" "}
                  {formatDate(project.endDate)}
                </div>
                <div>
                  <span className="font-semibold">Tạo lúc: </span>
                  {formatDate(project.createdAt)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">
                Thành viên
              </h4>
              <div className="space-y-2 text-sm text-slate-700">
                {project.members?.length ? (
                  project.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                    >
                      <div>
                        <div className="font-semibold">
                          {m.username || `User #${m.userId}`}
                        </div>
                        <div className="text-xs text-slate-500">
                          ID: {m.userId}
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {m.role}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chưa có thành viên</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">
                Guidelines
              </h4>
              <div className="space-y-2 text-sm text-slate-700">
                {guidelines.length ? (
                  guidelines.map((g) => (
                    <div
                      key={g.id}
                      className="border border-slate-100 rounded-lg px-3 py-2"
                    >
                      <div className="font-semibold">{g.title}</div>
                      <div className="text-xs text-slate-500 line-clamp-2">
                        {g.contentMarkdown || "—"}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chưa có guideline</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800">
                  Label Schemas & Labels
                </h4>
                <span className="text-xs text-slate-500">
                  {schemas.length} schema
                </span>
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                {schemas.length ? (
                  schemas.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg border border-slate-100 px-3 py-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold">{s.schemaName}</div>
                          <div className="text-xs text-slate-500">
                            {s.annotationType}
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {labelsMap[s.id]?.length || 0} labels
                        </span>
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
                        <p className="text-xs text-slate-500 mt-1">
                          Chưa có label
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chưa có label schema</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-800">
                  Datasets
                </h4>
                <span className="text-xs text-slate-500">
                  {datasets.length} dataset
                </span>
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
                        <div className="text-xs text-slate-500">
                          {d.itemCount ?? 0} items
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedDataset(d)}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chưa có dataset</p>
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
    </div>
  );
}

export default ManagerProjectsDetailPage;
