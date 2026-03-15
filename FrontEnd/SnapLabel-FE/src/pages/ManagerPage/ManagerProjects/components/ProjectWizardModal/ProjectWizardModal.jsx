import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  fetchProjectsRequest,
  fetchWizardBootstrapRequest,
  submitProjectWizardRequest,
} from "../../../../../feature/project/projectSlice";
import { normalizeInputDateTime } from "../../../../../util/format";
import {
  hasMinimumProjectDuration,
  isProjectDateTimeBeforeCurrent,
} from "../../../../../util/projectDateValidation";
import Step1ProjectInfo from "./components/Step1ProjectInfo";
import Step2LabelSchema from "./components/Step2LabelSchema";
import Step3Dataset from "./components/Step3Dataset";
import Step4Guideline from "./components/Step4Guideline";
import Step5Members from "./components/Step5Members";
import Step6Confirmation from "./components/Step6Confirmation";

const stepTitles = [
  "Project Information",
  "Label schema and labels",
  "Select Dataset",
  "Guideline",
  "Members",
  "Confirmation",
];

const initialProjectInfo = {
  name: "",
  description: "",
  status: "DRAFT",
  startDate: "",
  endDateTime: "",
};

const initialLabelSchema = {
  schemaName: "",
  annotationType: "BOUNDING_BOX",
  description: "",
};

const initialLabels = [{ labelName: "" }];
const initialGuidelines = [{ title: "", contentMarkdown: "", attachmentUrl: "" }];
const initialMembers = [{ userId: "", role: "ANNOTATOR" }];

const hasValidationErrors = (value) => {
  if (!value) return false;
  if (typeof value === "string") return !!value;
  if (Array.isArray(value)) return value.some(hasValidationErrors);
  if (typeof value === "object") {
    return Object.values(value).some(hasValidationErrors);
  }
  return false;
};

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
                ? "bg-indigo-600 text-white"
                : active
                  ? "border border-indigo-200 bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {idx + 1}
          </span>
          <span
            className={`text-sm ${
              active ? "font-semibold text-indigo-700" : "text-slate-600"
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
  const { assignableUsers, availableDatasets, loading, error } = useSelector(
    (state) => state.project.wizard,
  );
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showStepErrors, setShowStepErrors] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const [projectInfo, setProjectInfo] = useState(initialProjectInfo);
  const [labelSchema, setLabelSchema] = useState(initialLabelSchema);
  const [labels, setLabels] = useState(initialLabels);
  const [selectedDatasetIds, setSelectedDatasetIds] = useState([]);
  const [guidelines, setGuidelines] = useState(initialGuidelines);
  const [members, setMembers] = useState(initialMembers);

  const resetWizardState = useCallback(() => {
    setStep(0);
    setSubmitting(false);
    setShowStepErrors(false);
    setShowCloseConfirm(false);
    setProjectInfo(initialProjectInfo);
    setLabelSchema(initialLabelSchema);
    setLabels(initialLabels);
    setSelectedDatasetIds([]);
    setGuidelines(initialGuidelines);
    setMembers(initialMembers);
  }, []);

  const setStepAndHideErrors = useCallback((nextStep) => {
    setShowStepErrors(false);
    setStep(nextStep);
  }, []);

  useEffect(() => {
    if (!open) return;
    dispatch(fetchWizardBootstrapRequest());
  }, [dispatch, open]);

  const getStepErrors = useCallback(
    (stepIndex) => {
      if (stepIndex === 0) {
        const errors = {};
        if (!projectInfo.name?.trim()) errors.name = "Project name is required.";
        if (!projectInfo.startDate) errors.startDate = "Start date is required.";
        if (!projectInfo.endDateTime) errors.endDateTime = "End date is required.";
        if (
          projectInfo.startDate &&
          isProjectDateTimeBeforeCurrent(projectInfo.startDate)
        ) {
          errors.startDate =
            "Start date cannot be earlier than the current date and time.";
        }
        if (
          projectInfo.endDateTime &&
          isProjectDateTimeBeforeCurrent(projectInfo.endDateTime)
        ) {
          errors.endDateTime =
            "End date cannot be earlier than the current date and time.";
        }
        if (projectInfo.startDate && projectInfo.endDateTime) {
          if (
            new Date(projectInfo.endDateTime).getTime() <=
            new Date(projectInfo.startDate).getTime()
          ) {
            errors.dateRange = "End date must be later than start date.";
          } else if (
            !hasMinimumProjectDuration(
              projectInfo.startDate,
              projectInfo.endDateTime,
            )
          ) {
            errors.dateRange = "Project duration must be at least 1 day.";
          }
        }
        return errors;
      }

      if (stepIndex === 1) {
        const errors = {
          labelNames: {},
          duplicateLabelNames: {},
        };
        if (!labelSchema.schemaName?.trim()) {
          errors.schemaName = "Schema name is required.";
        }

        const nameMap = {};
        labels.forEach((label, idx) => {
          const name = label.labelName?.trim() || "";
          if (!name) {
            errors.labelNames[idx] = "Label name is required.";
            return;
          }
          const key = name.toLowerCase();
          if (!nameMap[key]) nameMap[key] = [];
          nameMap[key].push(idx);
        });

        Object.values(nameMap).forEach((indexes) => {
          if (indexes.length > 1) {
            indexes.forEach((index) => {
              errors.duplicateLabelNames[index] =
                "Duplicate label name is not allowed in the same schema.";
            });
          }
        });

        return errors;
      }

      if (stepIndex === 2) {
        const errors = {};
        if (!selectedDatasetIds.length) {
          errors.selectedDatasetIds = "Select at least one dataset.";
        }
        return errors;
      }

      if (stepIndex === 3) {
        const errors = { guidelineTitles: {} };
        guidelines.forEach((guideline, idx) => {
          if (!guideline.title?.trim()) {
            errors.guidelineTitles[idx] = "Guideline title is required.";
          }
        });
        if (Object.keys(errors.guidelineTitles).length > 0) {
          errors.summary = "Complete all guideline titles before continuing.";
        }
        return errors;
      }

      if (stepIndex === 4) {
        const errors = {};

        const hasAnnotator = members.some(
          (member) => member.userId && member.role === "ANNOTATOR",
        );
        const hasReviewer = members.some(
          (member) => member.userId && member.role === "REVIEWER",
        );
        if (!hasAnnotator && !hasReviewer) {
          errors.summary =
            "At least one annotator and at least one reviewer are required.";
        } else if (!hasAnnotator) {
          errors.summary = "At least one annotator is required.";
        } else if (!hasReviewer) {
          errors.summary = "At least one reviewer is required.";
        }
        return errors;
      }

      return {};
    },
    [guidelines, labelSchema.schemaName, labels, members, projectInfo, selectedDatasetIds],
  );

  const stepErrors = useMemo(() => getStepErrors(step), [getStepErrors, step]);
  const canNext = useMemo(
    () => !hasValidationErrors(stepErrors),
    [stepErrors],
  );

  const hasUnsavedChanges = useMemo(
    () =>
      !!projectInfo.name?.trim() ||
      !!projectInfo.description?.trim() ||
      projectInfo.status !== initialProjectInfo.status ||
      !!projectInfo.startDate ||
      !!projectInfo.endDateTime ||
      !!labelSchema.schemaName?.trim() ||
      !!labelSchema.description?.trim() ||
      labelSchema.annotationType !== initialLabelSchema.annotationType ||
      labels.length > 1 ||
      labels.some((label) => !!label.labelName?.trim()) ||
      selectedDatasetIds.length > 0 ||
      guidelines.length > 1 ||
      guidelines.some(
        (guideline) =>
          !!guideline.title?.trim() || !!guideline.contentMarkdown?.trim(),
      ) ||
      members.length > 1 ||
      members.some(
        (member) => !!member.userId || member.role !== initialMembers[0].role,
      ),
    [guidelines, labelSchema, labels, members, projectInfo, selectedDatasetIds],
  );

  const confirmCloseModal = () => {
    setShowCloseConfirm(false);
    resetWizardState();
    onClose();
  };

  const handleCloseModal = () => {
    if (submitting) return;
    if (hasUnsavedChanges) {
      setShowCloseConfirm(true);
      return;
    }
    confirmCloseModal();
  };

  const handleSubmit = () => {
    for (let checkStep = 0; checkStep <= 4; checkStep += 1) {
      const errors = getStepErrors(checkStep);
      if (hasValidationErrors(errors)) {
        setStep(checkStep);
        setShowStepErrors(true);
        toast.error("Please complete all required fields before submitting.");
        return;
      }
    }

    setSubmitting(true);
    const projectPayload = {
      name: projectInfo.name?.trim(),
      description: projectInfo.description,
      status: projectInfo.status,
      startDate: normalizeInputDateTime(projectInfo.startDate),
      endDate: normalizeInputDateTime(projectInfo.endDateTime),
      members: members
        .filter((member) => member.userId)
        .map((member) => ({
          userId: Number(member.userId),
          role: member.role,
        })),
    };

    dispatch(
      submitProjectWizardRequest({
        payload: {
          projectPayload,
          selectedDatasetIds,
          labelSchema,
          labels,
          guidelines,
        },
        onSuccess: () => {
          toast.success("Project and configuration created successfully.");
          dispatch(fetchProjectsRequest());
          resetWizardState();
          onClose();
        },
        onError: (msg) => {
          toast.error(msg || "Failed to create project.");
          setSubmitting(false);
        },
      }),
    );
  };

  const goNext = () => {
    if (!canNext) {
      setShowStepErrors(true);
      return;
    }
    if (step < stepTitles.length - 1) {
      setStepAndHideErrors((currentStep) => currentStep + 1);
    }
  };

  const goBack = () => {
    if (step > 0) {
      setStepAndHideErrors((currentStep) => currentStep - 1);
    }
  };

  if (!open) return null;

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <Step1ProjectInfo
            projectInfo={projectInfo}
            setProjectInfo={setProjectInfo}
            errors={stepErrors}
            showErrors={showStepErrors}
          />
        );
      case 1:
        return (
          <Step2LabelSchema
            labelSchema={labelSchema}
            setLabelSchema={setLabelSchema}
            labels={labels}
            setLabels={setLabels}
            errors={stepErrors}
            showErrors={showStepErrors}
          />
        );
      case 2:
        return (
          <Step3Dataset
            availableDatasets={availableDatasets}
            selectedDatasetIds={selectedDatasetIds}
            setSelectedDatasetIds={setSelectedDatasetIds}
            loadingDatasets={loading}
            datasetError={error}
            errors={stepErrors}
            showErrors={showStepErrors}
          />
        );
      case 3:
        return (
          <Step4Guideline
            guidelines={guidelines}
            setGuidelines={setGuidelines}
            errors={stepErrors}
            showErrors={showStepErrors}
          />
        );
      case 4:
        return (
          <Step5Members
            members={members}
            setMembers={setMembers}
            assignableUsers={assignableUsers}
            loadingUsers={loading}
            userError={error}
            errors={stepErrors}
            showErrors={showStepErrors}
            enableSearch={false}
            showEmailInUserOption={false}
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
      <div className="w-full max-w-5xl rounded-2xl border border-slate-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Create New Project (6 steps)
            </h3>
            <p className="text-xs text-slate-500">
              Select datasets and configure project settings before creating.
            </p>
          </div>
          <button
            onClick={handleCloseModal}
            className="text-sm font-semibold text-slate-500 hover:text-slate-800"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 px-6 py-4">
          <StepIndicator current={step} />
          {renderStep()}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button
            onClick={goBack}
            disabled={step === 0 || submitting}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50"
          >
            Back
          </button>
          <div className="flex gap-3">
            {step < stepTitles.length - 1 && (
              <button
                onClick={goNext}
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Next
              </button>
            )}
            {step === stepTitles.length - 1 && (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit and Create Project"}
              </button>
            )}
          </div>
        </div>
      </div>

      {showCloseConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Discard unsaved changes?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Your unsaved changes will be lost if you close this wizard now.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setShowCloseConfirm(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Keep editing
              </button>
              <button
                onClick={confirmCloseModal}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Discard and close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectWizardModal;
