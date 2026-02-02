import React, { useEffect, useMemo, useState } from "react";
import {
  createDataset,
  createGuideline,
  createLabel,
  createLabelSchema,
  createProject,
  fetchAssignableUsers,
} from "../../../feature/project/projectAPI";
import { useDispatch } from "react-redux";
import { fetchProjectsRequest } from "../../../feature/project/projectSlice";
import { toast } from "react-toastify";

const stepTitles = [
  "Thông tin dự án",
  "Label schema & labels",
  "Dataset",
  "Guideline",
  "Thành viên",
  "Xác nhận",
];

const annotationTypes = [
  "CLASSIFICATION",
  "BOUNDING_BOX",
  "POLYGON",
  "SEGMENTATION",
  "KEYPOINT",
  "LINE",
];

const memberRoles = ["ANNOTATOR", "REVIEWER"];

const StepIndicator = ({ current }) => (
  <div className="flex flex-wrap items-center gap-3">
    {stepTitles.map((title, idx) => {
      const active = idx === current;
      const done = idx < current;
      return (
        <div key={idx} className="flex items-center gap-2">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
              done
                ? "bg-emerald-600 text-white"
                : active
                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {idx + 1}
          </span>
          <span
            className={`text-sm ${
              active ? "text-emerald-700 font-semibold" : "text-slate-600"
            }`}
          >
            {title}
          </span>
          {idx !== stepTitles.length - 1 && (
            <span className="h-px w-8 bg-slate-200" />
          )}
        </div>
      );
    })}
  </div>
);

const ProjectWizardModal = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [projectInfo, setProjectInfo] = useState({
    name: "",
    description: "",
    status: "DRAFT",
    startDate: "",
    endDateTime: "",
  });

  const [labelSchema, setLabelSchema] = useState({
    schemaName: "",
    annotationType: "BOUNDING_BOX",
    description: "",
  });

  const [labels, setLabels] = useState([
    { labelName: "", colorCode: "#22c55e", shortcutKey: "" },
  ]);

  const [datasets, setDatasets] = useState([{ name: "", files: [] }]);

  const [guidelines, setGuidelines] = useState([
    { title: "", contentMarkdown: "" },
  ]);

  const [members, setMembers] = useState([{ userId: "", role: "ANNOTATOR" }]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState("");

  const formatLocalDateTime = (date) => {
    if (!date) return null;
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate(),
    )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
      date.getSeconds(),
    )}`;
  };

  const normalizeInputDateTime = (value) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return formatLocalDateTime(d);
  };

  useEffect(() => {
    if (!open) return;
    const loadUsers = async () => {
      setLoadingUsers(true);
      setUserError("");
      try {
        const users = await fetchAssignableUsers();
        setAssignableUsers(users || []);
      } catch (err) {
        setUserError("Không tải được danh sách Annotator/Reviewer");
      } finally {
        setLoadingUsers(false);
      }
    };
    loadUsers();
  }, [open]);

  const addRow = (setter, template) => {
    setter((prev) => [...prev, template]);
  };

  const removeRow = (setter, index) => {
    setter((prev) => prev.filter((_, i) => i !== index));
  };

  const canNext = useMemo(() => {
    if (step === 0)
      return (
        !!projectInfo.name &&
        projectInfo.status &&
        projectInfo.endDateTime
      );
    if (step === 1)
      return !!labelSchema.schemaName && labels.every((l) => l.labelName);
    if (step === 2)
      return (
        datasets.length > 0 &&
        datasets.every((d) => d.name && d.files.length > 0)
      );
    if (step === 3) return guidelines.every((g) => g.title);
    if (step === 4)
      return (
        members.length > 0 && members.every((m) => m.userId !== "" && m.role)
      );
    return true;
  }, [step, projectInfo, labelSchema, labels, datasets, guidelines, members]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Step 1 + members: create project
      const projectPayload = {
        name: projectInfo.name,
        description: projectInfo.description,
        status: projectInfo.status,
        startDate: formatLocalDateTime(new Date()), // thời điểm bấm submit
        endDate: normalizeInputDateTime(projectInfo.endDateTime),
        members: members
          .filter((m) => m.userId)
          .map((m) => ({
            userId: Number(m.userId),
            role: m.role,
          })),
      };
      const project = await createProject(projectPayload);
      const projectId = project?.id;
      if (!projectId) throw new Error("Không lấy được projectId");

      // Step 2: label schema
      let schemaId = null;
      if (labelSchema.schemaName) {
        const schema = await createLabelSchema(projectId, labelSchema);
        schemaId = schema?.id;
      }

      // Step 2b: labels
      if (schemaId) {
        const labelCalls = labels
          .filter((l) => l.labelName)
          .map((l) => createLabel(schemaId, l));
        await Promise.all(labelCalls);
      }

      // Step 3: dataset (no file upload here)
      // Step 3: multiple datasets
      for (const d of datasets) {
        if (d.name && d.files.length) {
          const formData = new FormData();
          formData.append("name", d.name);
          d.files.forEach((f) => formData.append("files", f));
          await createDataset(projectId, formData);
        }
      }

      // Step 4: guidelines
      const guideCalls = guidelines
        .filter((g) => g.title)
        .map((g) => createGuideline(projectId, g));
      if (guideCalls.length) await Promise.all(guideCalls);

      toast.success("Tạo dự án và cấu hình thành công!");
      dispatch(fetchProjectsRequest());
      onClose();
      setStep(0);
    } catch (err) {
      const msg =
        err?.response?.data?.message || err.message || "Lỗi tạo dự án";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (step < stepTitles.length - 1) setStep((s) => s + 1);
  };
  const goBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 px-4 py-6">
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Tạo dự án mới (6 bước)
            </h3>
            <p className="text-xs text-slate-500">
              Thu thập thông tin, label, dataset, guideline, thành viên rồi gửi
              lên backend.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-4 space-y-6">
          <StepIndicator current={step} />

          {/* Step content */}
          {step === 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">
                  Tên dự án <span className="text-rose-500">*</span>
                </label>
                <input
                  value={projectInfo.name}
                  onChange={(e) =>
                    setProjectInfo((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="VD: Traffic Sign Labeling"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">
                  Trạng thái
                </label>
                <select
                  value={projectInfo.status}
                  onChange={(e) =>
                    setProjectInfo((p) => ({ ...p, status: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                >
                  {["DRAFT", "ACTIVE", "ARCHIVED"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">
                  Ngày bắt đầu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={projectInfo.startDate}
                  onChange={(e) =>
                    setProjectInfo((p) => ({ ...p, startDate: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">
                  Ngày kết thúc <span className="text-rose-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={projectInfo.endDateTime}
                  onChange={(e) =>
                    setProjectInfo((p) => ({ ...p, endDateTime: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-700">
                  Mô tả
                </label>
                <textarea
                  value={projectInfo.description}
                  onChange={(e) =>
                    setProjectInfo((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  rows={3}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                  placeholder="Mục tiêu, yêu cầu annotation..."
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    Schema name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    value={labelSchema.schemaName}
                    onChange={(e) =>
                      setLabelSchema((p) => ({
                        ...p,
                        schemaName: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    Annotation type
                  </label>
                  <select
                    value={labelSchema.annotationType}
                    onChange={(e) =>
                      setLabelSchema((p) => ({
                        ...p,
                        annotationType: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                  >
                    {annotationTypes.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    Mô tả schema
                  </label>
                  <input
                    value={labelSchema.description}
                    onChange={(e) =>
                      setLabelSchema((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">Labels</h4>
                <button
                  onClick={() =>
                    addRow(setLabels, {
                      labelName: "",
                      colorCode: "#22c55e",
                      shortcutKey: "",
                    })
                  }
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  + Thêm label
                </button>
              </div>
              <div className="space-y-3">
                {labels.map((l, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 md:grid-cols-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                  >
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600">Tên</label>
                      <input
                        value={l.labelName}
                        onChange={(e) =>
                          setLabels((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, labelName: e.target.value }
                                : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                        placeholder="Car, Person..."
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600">
                        Mã màu (#hex)
                      </label>
                      <input
                        value={l.colorCode}
                        onChange={(e) =>
                          setLabels((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, colorCode: e.target.value }
                                : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                        placeholder="#22c55e"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600">Phím tắt</label>
                      <input
                        value={l.shortcutKey}
                        onChange={(e) =>
                          setLabels((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, shortcutKey: e.target.value }
                                : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                        placeholder="Q / W / E..."
                      />
                    </div>
                    <div className="flex items-center justify-end">
                      {labels.length > 1 && (
                        <button
                          onClick={() => removeRow(setLabels, idx)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">
                  Datasets
                </h4>
                <button
                  onClick={() => addRow(setDatasets, { name: "", files: [] })}
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  + Thêm dataset
                </button>
              </div>

              {datasets.map((dataset, idx) => (
                <div
                  key={idx}
                  className="grid gap-4 md:grid-cols-2 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                >
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">
                      Tên dataset <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={dataset.name}
                      onChange={(e) =>
                        setDatasets((prev) =>
                          prev.map((d, i) =>
                            i === idx ? { ...d, name: e.target.value } : d
                          )
                        )
                      }
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                      placeholder="VD: TrafficSigns v1"
                    />
                  </div>
                  <div className="md:col-span-2 flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">
                      Upload file (.zip hoặc nhiều file){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="file"
                      accept=".zip,image/*"
                      multiple
                      onChange={(e) =>
                        setDatasets((prev) =>
                          prev.map((d, i) =>
                            i === idx
                              ? {
                                  ...d,
                                  files: Array.from(e.target.files || []),
                                }
                              : d
                          )
                        )
                      }
                      className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <p className="text-xs text-slate-500">
                      Backend sẽ xử lý file zip để giải nén ra nhiều data items.
                    </p>
                    {dataset.files.length > 0 && (
                      <div className="text-xs text-slate-600">
                        Đã chọn: {dataset.files.map((f) => f.name).join(", ")}
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2 flex justify-between items-center">
                    <p className="text-xs text-slate-500">
                      Tối thiểu cần tên dataset và file (bắt buộc).
                    </p>
                    {datasets.length > 1 && (
                      <button
                        onClick={() => removeRow(setDatasets, idx)}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Xóa dataset
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">
                  Guidelines
                </h4>
                <button
                  onClick={() =>
                    addRow(setGuidelines, {
                      title: "",
                      contentMarkdown: "",
                      attachmentUrl: "",
                    })
                  }
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  + Thêm guideline
                </button>
              </div>
              {guidelines.map((g, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 md:grid-cols-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                >
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-600">
                      Tiêu đề <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={g.title}
                      onChange={(e) =>
                        setGuidelines((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, title: e.target.value }
                              : item
                          )
                        )
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="text-xs text-slate-600">
                      Nội dung (markdown)
                    </label>
                    <textarea
                      value={g.contentMarkdown}
                      onChange={(e) =>
                        setGuidelines((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, contentMarkdown: e.target.value }
                              : item
                          )
                        )
                      }
                      rows={2}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-end">
                    {guidelines.length > 1 && (
                      <button
                        onClick={() => removeRow(setGuidelines, idx)}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">
                  Thành viên (annotator/reviewer)
                </h4>
                <button
                  onClick={() =>
                    addRow(setMembers, { userId: "", role: "ANNOTATOR" })
                  }
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  + Thêm thành viên
                </button>
              </div>
              {members.map((m, idx) => {
                const selectedIds = members
                  .filter((_, i) => i !== idx)
                  .map((it) => String(it.userId));
                const filteredUsers = assignableUsers.filter(
                  (u) =>
                    u.roleName === m.role && !selectedIds.includes(String(u.id)),
                );
                return (
                  <div
                    key={idx}
                    className="grid gap-3 md:grid-cols-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                  >
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600">
                        Vai trò <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={m.role}
                        onChange={(e) =>
                          setMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, role: e.target.value, userId: "" } : item,
                            ),
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                      >
                        {memberRoles.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-600">
                        Người dùng <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={m.userId}
                        onChange={(e) =>
                          setMembers((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, userId: e.target.value }
                                : item,
                            ),
                          )
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                        disabled={loadingUsers || !!userError}
                      >
                        <option value="">Chọn người dùng</option>
                        {filteredUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.username || u.fullName || `User ${u.id}`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-end">
                      {members.length > 1 && (
                        <button
                          onClick={() => removeRow(setMembers, idx)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {loadingUsers && (
                <p className="text-xs text-slate-500">Đang tải danh sách...</p>
              )}
              {userError && (
                <p className="text-xs text-rose-500">{userError}</p>
              )}
              <p className="text-xs text-slate-500">
                Bạn có thể tra ID người dùng ở trang Quản lý người dùng hoặc API
                /admin/users.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 text-sm text-slate-700">
              <h4 className="text-base font-semibold text-slate-900">
                Tổng quan
              </h4>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-2">
                <div>
                  <span className="font-semibold">Tên:</span> {projectInfo.name}
                </div>
                <div>
                  <span className="font-semibold">Trạng thái:</span>{" "}
                  {projectInfo.status}
                </div>
                <div>
                  <span className="font-semibold">Thời gian:</span>{" "}
                  {projectInfo.startDate || "—"} đến {projectInfo.endDateTime || "—"}
                </div>
                <div>
                  <span className="font-semibold">Mô tả:</span>{" "}
                  {projectInfo.description || "—"}
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <h5 className="font-semibold text-slate-800 mb-1">Schema</h5>
                  <p>{labelSchema.schemaName || "—"}</p>
                  <p className="text-xs text-slate-500">
                    {labelSchema.annotationType}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <h5 className="font-semibold text-slate-800 mb-1">
                    Datasets
                  </h5>
                  {datasets.length ? (
                    <ul className="space-y-1 text-xs">
                      {datasets.map((d, i) => (
                        <li key={i}>
                          {d.name} - {d.files?.length || 0} file
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Chưa có dataset</p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <h5 className="font-semibold text-slate-800 mb-1">
                    Thành viên
                  </h5>
                  {members.length ? (
                    <ul className="space-y-1 text-xs">
                      {members.map((m, i) => (
                        <li key={i}>
                          #{m.userId} - {m.role}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Chưa thêm</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                <h5 className="font-semibold text-slate-800 mb-1">Labels</h5>
                {labels.length ? (
                  <div className="flex flex-wrap gap-2">
                    {labels.map((l, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold"
                      >
                        {l.labelName || "Chưa đặt tên"}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Chưa có label</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                <h5 className="font-semibold text-slate-800 mb-1">
                  Guidelines
                </h5>
                {guidelines.length ? (
                  <ul className="list-disc pl-4 space-y-1">
                    {guidelines.map((g, i) => (
                      <li key={i}>{g.title || "Chưa có tiêu đề"}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">Chưa thêm guideline</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            onClick={goBack}
            disabled={step === 0 || submitting}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-200 hover:border-emerald-200 hover:text-emerald-700 disabled:opacity-50"
          >
            Quay lại
          </button>
          <div className="flex gap-3">
            {step < stepTitles.length - 1 && (
              <button
                onClick={goNext}
                disabled={!canNext || submitting}
                className="rounded-lg px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                Tiếp tục
              </button>
            )}
            {step === stepTitles.length - 1 && (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Đang gửi..." : "Submit & Tạo dự án"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectWizardModal;
