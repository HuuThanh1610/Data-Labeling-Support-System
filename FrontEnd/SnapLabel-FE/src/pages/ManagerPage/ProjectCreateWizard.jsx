import React, { useMemo, useState } from "react";
import { apiClient } from "../../constant/common";
import { toast } from "react-toastify";

const steps = [
  { key: "info", title: "Step 1: Basic Info" },
  { key: "dataset", title: "Step 2: Dataset" },
  { key: "schema", title: "Step 3: Label Schema" },
  { key: "team", title: "Step 4: Team" },
  { key: "review", title: "Step 5: Review & Launch" },
];

const StatusOption = ({ value, current, onSelect }) => {
  const isActive = current === value;
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
        isActive
          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
          : "border-slate-200 text-slate-700 hover:border-slate-300"
      }`}
    >
      {value}
    </button>
  );
};

const Chip = ({ label, onRemove }) => (
  <span className="mr-2 mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
    {label}
    <button type="button" onClick={onRemove} className="text-slate-400 hover:text-rose-500">
      ×
    </button>
  </span>
);

function ProjectCreateWizard() {
  const [activeStep, setActiveStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const [project, setProject] = useState(null); // created after final confirmation
  const [datasets, setDatasets] = useState([]);
  const [schema, setSchema] = useState(null);
  const [labels, setLabels] = useState([]);
  const [team, setTeam] = useState({
    annotators: "",
    reviewers: "",
  });

  const [infoForm, setInfoForm] = useState({
    name: "",
    description: "",
    status: "DRAFT",
  });
  const [datasetForms, setDatasetForms] = useState([
    { id: 1, name: "", files: [] },
  ]);
  const [schemaForm, setSchemaForm] = useState({
    schemaName: "",
    annotationType: "BOUNDING_BOX",
    description: "",
    labelInput: "",
  });

  const progressPct = useMemo(() => ((activeStep + 1) / steps.length) * 100, [activeStep]);

  const nextStep = async () => {
    if (activeStep === 0) {
      if (!infoForm.name.trim()) {
        toast.warn("Vui lòng nhập tên dự án");
        return;
      }
      setActiveStep(1);
    } else if (activeStep === 1) {
      const hasEmptyName = datasetForms.some((d) => !d.name.trim());
      if (datasetForms.length === 0 || hasEmptyName) {
        toast.warn("Mỗi dataset cần có tên.");
        return;
      }
      setActiveStep(2);
    } else if (activeStep === 2) {
      if (!schemaForm.schemaName.trim()) {
        toast.warn("Vui lòng nhập tên label schema");
        return;
      }
      setActiveStep(3);
    } else if (activeStep === 3) {
      setActiveStep(4);
    } else {
      await submitAll();
    }
  };

  const prevStep = () => {
    if (activeStep > 0) setActiveStep(activeStep - 1);
  };

  const submitAll = async () => {
    setCreating(true);
    try {
      // 1) Create project
      const client = apiClient(true);
      const resProject = await client.post("/projects", {
        name: infoForm.name,
        description: infoForm.description,
        status: infoForm.status,
      });
      const createdProject = resProject.data;
      setProject(createdProject);

      // 2) Create datasets (with files)
      const createdDatasets = [];
      for (const d of datasetForms) {
        const formData = new FormData();
        formData.append("name", d.name);
        if (d.files && d.files.length) {
          d.files.forEach((file) => formData.append("files", file));
        }
        const res = await client.post(`/projects/${createdProject.id}/datasets`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        createdDatasets.push(res.data);
      }
      setDatasets(createdDatasets);

      // 3) Create schema and labels
      let schemaCreated = null;
      if (schemaForm.schemaName.trim()) {
        const resSchema = await client.post(`/projects/${createdProject.id}/label-schemas`, {
          schemaName: schemaForm.schemaName,
          annotationType: schemaForm.annotationType,
          description: schemaForm.description,
        });
        schemaCreated = resSchema.data;
        setSchema(schemaCreated);

        if (labels.length) {
          const requests = labels.map((label) =>
            client.post(`/label-schemas/${schemaCreated.id}/labels`, {
              labelName: label,
              colorCode: "#007BFF",
              shortcutKey: null,
            })
          );
          await Promise.all(requests);
        }
      }

      toast.success("Dự án đã được tạo sau khi review");
    } catch (err) {
      toast.error("Tạo dự án thất bại, hãy kiểm tra và thử lại");
      throw err;
    } finally {
      setCreating(false);
    }
  };

  const addLabel = () => {
    const name = schemaForm.labelInput.trim();
    if (!name) return;
    if (labels.includes(name)) return;
    setLabels([...labels, name]);
    setSchemaForm({ ...schemaForm, labelInput: "" });
  };

  const renderStep = () => {
    if (activeStep === 0) {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-900">Project Name</label>
            <input
              value={infoForm.name}
              onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })}
              placeholder="Enter project name"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-900">Description</label>
            <textarea
              value={infoForm.description}
              onChange={(e) => setInfoForm({ ...infoForm, description: e.target.value })}
              rows={4}
              placeholder="Provide context, goals, requirements..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-900">Status</label>
            <div className="mt-2 flex gap-2">
              {["DRAFT", "ACTIVE", "ARCHIVED"].map((s) => (
                <StatusOption
                  key={s}
                  value={s}
                  current={infoForm.status}
                  onSelect={(v) => setInfoForm({ ...infoForm, status: v })}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeStep === 1) {
      return (
        <div className="space-y-4">
          <div className="space-y-4">
            {datasetForms.map((d, idx) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-800">
                    Dataset #{idx + 1}
                  </div>
                  {datasetForms.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDatasetForms(datasetForms.filter((x) => x.id !== d.id))
                      }
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Xóa
                    </button>
                  )}
                </div>
                <label className="text-sm font-semibold text-slate-900">Dataset name</label>
                <input
                  value={d.name}
                  onChange={(e) =>
                    setDatasetForms((prev) =>
                      prev.map((x) =>
                        x.id === d.id ? { ...x, name: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Ex: traffic_signs_q1"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
                />
                <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-slate-700">
                  <p className="text-sm font-semibold">Upload dataset (.zip)</p>
                  <p className="text-xs text-slate-500">Kéo thả hoặc chọn tệp ZIP chứa ảnh</p>
                  <input
                    type="file"
                    accept=".zip"
                    className="mt-3 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      setDatasetForms((prev) =>
                        prev.map((x) => (x.id === d.id ? { ...x, files } : x))
                      );
                    }}
                  />
                  {d.files.length > 0 && (
                    <p className="mt-2 text-xs text-emerald-700">
                      {d.files[0].name} ({Math.round(d.files[0].size / 1024 / 1024)} MB)
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() =>
                setDatasetForms((prev) => [
                  ...prev,
                  { id: Date.now(), name: "", files: [] },
                ])
              }
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              + Thêm dataset
            </button>
            {datasets.length > 0 && (
              <span className="text-sm font-semibold text-emerald-700">
                Đã tạo {datasets.length} dataset
              </span>
            )}
          </div>
        </div>
      );
    }

    if (activeStep === 2) {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-900">Label Schema Name</label>
            <input
              value={schemaForm.schemaName}
              onChange={(e) => setSchemaForm({ ...schemaForm, schemaName: e.target.value })}
              placeholder="VD: bounding_box_v1"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-900">Annotation Type</label>
            <select
              value={schemaForm.annotationType}
              onChange={(e) => setSchemaForm({ ...schemaForm, annotationType: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            >
              <option value="BOUNDING_BOX">Bounding Box</option>
              <option value="POLYGON">Polygon</option>
              <option value="KEYPOINT">Keypoint</option>
              <option value="CUBOID">Cuboid</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-900">Labels</label>
            <div className="flex gap-2">
              <input
                value={schemaForm.labelInput}
                onChange={(e) => setSchemaForm({ ...schemaForm, labelInput: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addLabel();
                  }
                }}
                placeholder="Nhập label và Enter"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={addLabel}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Thêm
              </button>
            </div>
            <div className="mt-3 flex flex-wrap">
              {labels.map((l) => (
                <Chip key={l} label={l} onRemove={() => setLabels(labels.filter((x) => x !== l))} />
              ))}
              {labels.length === 0 && (
                <p className="text-xs text-slate-500">Chưa có label nào, thêm ít nhất 1.</p>
              )}
            </div>
          </div>
          {schema && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Schema đã tạo: {schema.schemaName} (ID: {schema.id})
            </div>
          )}
        </div>
      );
    }

    if (activeStep === 3) {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-900">
              Annotator IDs (comma separated)
            </label>
            <input
              value={team.annotators}
              onChange={(e) => setTeam({ ...team, annotators: e.target.value })}
              placeholder="Ví dụ: 12,15,21"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-900">
              Reviewer IDs (comma separated)
            </label>
            <input
              value={team.reviewers}
              onChange={(e) => setTeam({ ...team, reviewers: e.target.value })}
              placeholder="Ví dụ: 5,8"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Backend hiện chưa có API gán annotator/reviewer cho project. Lưu tạm danh sách ID để
            bạn xử lý sau khi BE bổ sung.
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4 text-slate-900">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-emerald-700">1. Project Info</h3>
            <span className="text-xs text-slate-500">{infoForm.status}</span>
          </div>
          <p className="text-sm text-slate-800">{infoForm.name}</p>
          <p className="mt-1 text-sm text-slate-600">{infoForm.description || "No description"}</p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-lg font-semibold text-emerald-700">2. Datasets</h3>
            <ul className="list-disc pl-4 text-sm text-slate-800 space-y-1">
              {(datasets.length ? datasets : datasetForms).map((d) => (
                <li key={d.id}>
                  {d.name || "(chưa đặt tên)"}
                  {datasets.length > 0 && d.itemCount !== undefined && ` — ${d.itemCount} items (ID: ${d.id})`}
                  {d.files && d.files.length > 0 && (
                    <span className="text-slate-500">
                      {" "}
                      • {d.files[0].name} ({Math.round(d.files[0].size / 1024 / 1024)} MB)
                    </span>
                  )}
                  {!datasets.length && " — sẽ tạo khi bấm Finish"}
                </li>
              ))}
              {datasets.length === 0 && datasetForms.length === 0 && (
                <li className="text-slate-500">Chưa có dataset</li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-lg font-semibold text-emerald-700">3. Label Schema</h3>
            <p className="text-sm text-slate-800">
              {schema
                ? `${schema.schemaName} — ${schema.annotationType}`
                : schemaForm.schemaName
                ? `${schemaForm.schemaName} — ${schemaForm.annotationType} (sẽ tạo khi bấm Finish)`
                : "Chưa nhập schema name"}
            </p>
            <div className="mt-2 flex flex-wrap">
              {labels.map((l) => (
                <Chip key={l} label={l} onRemove={() => {}} />
              ))}
              {labels.length === 0 && (
                <span className="text-xs text-slate-500">
                  {schema ? "Schema đã tạo nhưng chưa có label" : "Chưa có label"}
                </span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-lg font-semibold text-emerald-700">4. Team (tạm lưu)</h3>
            <p className="text-sm text-slate-800">
              Annotators: {team.annotators || "Chưa nhập"}
            </p>
            <p className="text-sm text-slate-800">
              Reviewers: {team.reviewers || "Chưa nhập"}
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Kiểm tra lại thông tin trước khi launch. Hiện tại hệ thống chưa có API gán team hay launch,
          bạn có thể cập nhật thủ công sau khi tạo.
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Project Creation</p>
          <h1 className="text-3xl font-semibold text-slate-900">Wizard</h1>
          <p className="text-sm text-slate-600">
            Thu thập thông tin dự án, upload dataset và định nghĩa label schema theo thiết kế Figma.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-6">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>{steps[activeStep].title}</span>
              <span>
                Step {activeStep + 1} of {steps.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {renderStep()}

          <div className="mt-8 flex justify-between">
            <button
              type="button"
              onClick={prevStep}
              disabled={activeStep === 0 || creating}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Back
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => (window.location.href = "/manager/projects")}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={nextStep}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                {activeStep === steps.length - 1 ? "Finish" : "Next Step"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectCreateWizard;
