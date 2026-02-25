import React, { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  createDataset,
  createGuideline,
  createLabel,
  createLabelSchema,
  createProject,
  fetchAssignableUsers,
} from "../../../../../feature/project/projectAPI";
import { fetchProjectsRequest } from "../../../../../feature/project/projectSlice";
import { normalizeInputDateTime } from "../../../../../util/format";
import Step1ProjectInfo from "./components/Step1ProjectInfo";
import Step2LabelSchema from "./components/Step2LabelSchema";
import Step3Dataset from "./components/Step3Dataset";
import Step4Guideline from "./components/Step4Guideline";
import Step5Members from "./components/Step5Members";
import Step6Confirmation from "./components/Step6Confirmation";

const stepTitles = [
  "Thông tin dự án",
  "Label schema & labels",
  "Dataset",
  "Guideline",
  "Thành viên",
  "Xác nhận",
];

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

  const canNext = useMemo(() => {
    if (step === 0)
      return (
        !!projectInfo.name &&
        projectInfo.status &&
        projectInfo.startDate &&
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
    if (step === 4) {
      const hasAnnotator = members.some(
        (m) => m.userId && m.role === "ANNOTATOR",
      );
      const hasReviewer = members.some(
        (m) => m.userId && m.role === "REVIEWER",
      );
      return (
        members.length > 0 &&
        members.every((m) => m.userId !== "" && m.role) &&
        hasAnnotator &&
        hasReviewer
      );
    }
    return true;
  }, [step, projectInfo, labelSchema, labels, datasets, guidelines, members]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const projectPayload = {
        name: projectInfo.name,
        description: projectInfo.description,
        status: projectInfo.status,
        startDate: normalizeInputDateTime(projectInfo.startDate),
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

      let schemaId = null;
      if (labelSchema.schemaName) {
        const schema = await createLabelSchema(projectId, labelSchema);
        schemaId = schema?.id;
      }

      if (schemaId) {
        const labelCalls = labels
          .filter((l) => l.labelName)
          .map((l) => createLabel(schemaId, l));
        await Promise.all(labelCalls);
      }

      for (const d of datasets) {
        if (d.name && d.files.length) {
          const formData = new FormData();
          formData.append("name", d.name);
          d.files.forEach((f) => formData.append("files", f));
          await createDataset(projectId, formData);
        }
      }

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

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <Step1ProjectInfo
            projectInfo={projectInfo}
            setProjectInfo={setProjectInfo}
          />
        );
      case 1:
        return (
          <Step2LabelSchema
            labelSchema={labelSchema}
            setLabelSchema={setLabelSchema}
            labels={labels}
            setLabels={setLabels}
          />
        );
      case 2:
        return <Step3Dataset datasets={datasets} setDatasets={setDatasets} />;
      case 3:
        return (
          <Step4Guideline
            guidelines={guidelines}
            setGuidelines={setGuidelines}
          />
        );
      case 4:
        return (
          <Step5Members
            members={members}
            setMembers={setMembers}
            assignableUsers={assignableUsers}
            loadingUsers={loadingUsers}
            userError={userError}
          />
        );
      case 5:
        return (
          <Step6Confirmation
            projectInfo={projectInfo}
            labelSchema={labelSchema}
            labels={labels}
            datasets={datasets}
            guidelines={guidelines}
            members={members}
            assignableUsers={assignableUsers}
          />
        );
      default:
        return null;
    }
  };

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
          {renderStep()}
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
