import React, { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  attachDatasetToProject,
  createGuideline,
  createLabel,
  createLabelSchema,
  createProject,
  fetchAssignableUsers,
  fetchIndependentDatasets,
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
  "Thong tin du an",
  "Label schema and labels",
  "Chon dataset",
  "Guideline",
  "Thanh vien",
  "Xac nhan",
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

  const [availableDatasets, setAvailableDatasets] = useState([]);
  const [selectedDatasetIds, setSelectedDatasetIds] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [datasetError, setDatasetError] = useState("");

  const [guidelines, setGuidelines] = useState([
    { title: "", contentMarkdown: "" },
  ]);

  const [members, setMembers] = useState([{ userId: "", role: "ANNOTATOR" }]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState("");

  useEffect(() => {
    if (!open) return;

    const loadData = async () => {
      setLoadingUsers(true);
      setUserError("");
      setLoadingDatasets(true);
      setDatasetError("");
      try {
        const [users, datasets] = await Promise.all([
          fetchAssignableUsers(),
          fetchIndependentDatasets(),
        ]);
        setAssignableUsers(users || []);
        setAvailableDatasets(datasets || []);
      } catch {
        setUserError("Khong tai duoc danh sach Annotator/Reviewer");
        setDatasetError("Khong tai duoc danh sach dataset");
      } finally {
        setLoadingUsers(false);
        setLoadingDatasets(false);
      }
    };

    loadData();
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
    if (step === 2) return selectedDatasetIds.length > 0;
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
  }, [
    step,
    projectInfo,
    labelSchema,
    labels,
    selectedDatasetIds,
    guidelines,
    members,
  ]);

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
      if (!projectId) throw new Error("Khong lay duoc projectId");

      if (selectedDatasetIds.length > 0) {
        await Promise.all(
          selectedDatasetIds.map((datasetId) =>
            attachDatasetToProject(Number(datasetId), projectId),
          ),
        );
      }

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

      const guideCalls = guidelines
        .filter((g) => g.title)
        .map((g) => createGuideline(projectId, g));
      if (guideCalls.length) await Promise.all(guideCalls);

      toast.success("Tao du an va cau hinh thanh cong");
      dispatch(fetchProjectsRequest());
      onClose();
      setStep(0);
      setSelectedDatasetIds([]);
    } catch (err) {
      const msg =
        err?.response?.data?.message || err.message || "Loi tao du an";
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
        return (
          <Step3Dataset
            availableDatasets={availableDatasets}
            selectedDatasetIds={selectedDatasetIds}
            setSelectedDatasetIds={setSelectedDatasetIds}
            loadingDatasets={loadingDatasets}
            datasetError={datasetError}
          />
        );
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
            selectedDatasetIds={selectedDatasetIds}
            availableDatasets={availableDatasets}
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
            <h3 className="text-lg font-semibold text-slate-900">Tao du an moi (6 buoc)</h3>
            <p className="text-xs text-slate-500">
              Flow moi: tao dataset rieng, wizard project chi chon dataset de attach.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800"
          >
            x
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
            Quay lai
          </button>
          <div className="flex gap-3">
            {step < stepTitles.length - 1 && (
              <button
                onClick={goNext}
                disabled={!canNext || submitting}
                className="rounded-lg px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                Tiep tuc
              </button>
            )}
            {step === stepTitles.length - 1 && (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Dang gui..." : "Submit va tao du an"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectWizardModal;
