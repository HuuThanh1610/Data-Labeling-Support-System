import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiClient } from "../../constant/common";
import { toast } from "react-toastify";

function ManagerProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [schema, setSchema] = useState(null);
  const [labels, setLabels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const client = apiClient(true);
      try {
        setLoading(true);
        // 1) Project detail (API chắc chắn có)
        const resProject = await client.get(`/projects/${projectId}`);
        setProject(resProject.data);

        // 2) Datasets (nếu API khả dụng)
        try {
          const resDatasets = await client.get(
            `/projects/${projectId}/datasets`
          );
          setDatasets(resDatasets.data || []);
        } catch (dsErr) {
          console.warn("Dataset API not available or failed", dsErr);
          setDatasets([]);
        }

        // 3) Label schemas + labels (nếu API khả dụng)
        try {
          const resSchemas = await client.get(
            `/projects/${projectId}/label-schemas`
          );
          const schemas = resSchemas.data || [];
          if (schemas.length) {
            const picked = schemas[0];
            setSchema(picked);
            try {
              const resLabels = await client.get(
                `/label-schemas/${picked.id}/labels`
              );
              setLabels(resLabels.data || []);
            } catch (lbErr) {
              console.warn("Labels API failed", lbErr);
              setLabels([]);
            }
          } else {
            setSchema(null);
            setLabels([]);
          }
        } catch (scErr) {
          console.warn("Label schema API not available or failed", scErr);
          setSchema(null);
          setLabels([]);
        }
      } catch (err) {
        setError("Không tải được dữ liệu dự án");
        toast.error("Không tải được dữ liệu dự án");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId]);

  const progress = useMemo(() => {
    // hiện BE chưa trả tiến độ; tạm tính theo itemCount datasets
    const totalItems = datasets.reduce((sum, d) => sum + (d.itemCount || 0), 0);
    return {
      done: Math.round((totalItems || 0) * 0.6),
      pending: Math.round((totalItems || 0) * 0.3),
      returned: Math.round((totalItems || 0) * 0.1),
    };
  }, [datasets]);

  const total = progress.done + progress.pending + progress.returned;
  const pct = total ? Math.round((progress.done / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Project Detail
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            {project?.name || "Loading..."}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {project?.description || "Không có mô tả"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
            onClick={() => navigate(-1)}
          >
            Quay lại
          </button>
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            Chỉnh sửa
          </button>
        </div>
      </div>

      {loading && (
        <div className="rounded-xl border border-slate-100 bg-white p-4 text-sm text-slate-600">
          Đang tải dữ liệu dự án...
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Trạng thái</p>
          <p className="mt-1 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {project?.status || "N/A"}
          </p>
          <p className="mt-3 text-sm text-slate-500">Manager</p>
          <p className="text-sm font-semibold text-slate-900">
            {project?.managerName || "N/A"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Tiến độ</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {pct}% done
          </p>
          <p className="text-xs text-slate-500">
            Done {progress.done} · Pending {progress.pending} · Returned{" "}
            {progress.returned}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-900">Timeline</p>
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {project?.createdAt && (
              <li className="flex justify-between">
                <span>Khởi tạo</span>
                <span className="text-slate-500">
                  {new Date(project.createdAt).toLocaleDateString()}
                </span>
              </li>
            )}
            <li className="flex justify-between">
              <span>Hiện tại</span>
              <span className="text-slate-500">
                {new Date().toLocaleDateString()}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Datasets</h2>
            <button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
              Upload
            </button>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {datasets.map((d) => (
              <div
                key={d.id || d.name}
                className="py-3 flex items-start justify-between"
              >
                <div>
                  <p className="font-semibold text-slate-900">{d.name}</p>
                  <p className="text-xs text-slate-500">
                    {d.itemCount !== undefined ? `${d.itemCount} items` : "—"}
                  </p>
                  <button
                    className="mt-2 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
                    onClick={() =>
                      navigate(`/manager/projects/${projectId}/datasets/${d.id}`)
                    }
                  >
                    Xem chi tiết
                  </button>
                </div>
                <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Ready
                </span>
              </div>
            ))}
            {!datasets.length && (
              <div className="py-6 text-sm text-slate-500 text-center">
                Chưa có dataset.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Label schema</h2>
          <p className="mt-1 text-sm text-slate-700">
            {schema
              ? `${schema.schemaName} · ${schema.annotationType}`
              : "Chưa có schema"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {labels.map((l) => (
              <span
                key={l.id || l.labelName}
                className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                {l.labelName || l}
              </span>
            ))}
            {schema && !labels.length && (
              <span className="text-xs text-slate-500">
                Schema này chưa có label.
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Team</h2>
          <div className="mt-3">
            <p className="text-sm font-semibold text-slate-800">Annotators</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(project?.annotators || []).length === 0 && (
                <span className="text-xs text-slate-500">Chưa gán annotator.</span>
              )}
              {(project?.annotators || []).map((m) => (
                <span
                  key={m.id || m}
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {m.fullName || m.username || m}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-slate-800">Reviewers</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(project?.reviewers || []).length === 0 && (
                <span className="text-xs text-slate-500">Chưa gán reviewer.</span>
              )}
              {(project?.reviewers || []).map((m) => (
                <span
                  key={m.id || m}
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {m.fullName || m.username || m}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Notes</h2>
          <p className="text-sm text-slate-600">
            Khu vực đặt ghi chú, guideline nhanh cho dự án.
          </p>
          <button className="mt-3 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            Thêm ghi chú
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerProjectDetailPage;
