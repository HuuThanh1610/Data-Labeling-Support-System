import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import DOMPurify from "dompurify";
import useRealtimeRefresh from "../../../hooks/useRealtimeRefresh";
import {
  deleteProjectRequest,
  fetchProjectDetailRequest,
  fetchWizardBootstrapRequest,
  updateProjectRequest,
} from "../../../feature/project/projectSlice";
import { normalizeInputDateTime } from "../../../util/format";
import {
  getCurrentProjectDateTimeValue,
  getMinProjectEndDateTimeValue,
  hasMinimumProjectDuration,
  isProjectDateTimeBeforeCurrent,
} from "../../../util/projectDateValidation";
import DatasetDetails from "./components/DatasetDetails";
import Step3Dataset from "../ManagerProjects/components/ProjectWizardModal/components/Step3Dataset";
import Step4Guideline from "../ManagerProjects/components/ProjectWizardModal/components/Step4Guideline";
import Step5Members from "../ManagerProjects/components/ProjectWizardModal/components/Step5Members";
import {
  ProjectDetailLoadingSkeleton,
  SkeletonBlock,
} from "../ManagerProjects/components/ProjectFlowSkeletons";
import ProjectFinalizationPanel from "./components/ProjectFinalizationPanel";

const statusColors = {
  DRAFT: "bg-slate-50 text-slate-700 border-slate-200",
  ACTIVE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ARCHIVED: "bg-amber-50 text-amber-700 border-amber-200",
};

const editStepTitles = [
  "Project Information",
  "Labels",
  "Datasets",
  "Guidelines",
  "Members",
];

const hasValidationErrors = (value) => {
  if (!value) return false;
  if (typeof value === "string") return !!value;
  if (Array.isArray(value)) return value.some(hasValidationErrors);
  if (typeof value === "object")
    return Object.values(value).some(hasValidationErrors);
  return false;
};

function ManagerProjectsDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const {
    project,
    datasets,
    schemas,
    labelsMap,
    guidelines,
    loading: detailLoading,
    error: detailError,
    sectionErrors,
  } = useSelector((state) => state.project.projectDetail);
  const {
    assignableUsers,
    availableDatasets,
    loading: wizardLoading,
    error: wizardError,
  } = useSelector((state) => state.project.wizard);

  const [selectedDataset, setSelectedDataset] = useState(null);
  const [selectedGuideline, setSelectedGuideline] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openDiscardEditModal, setOpenDiscardEditModal] = useState(false);
  const [editStep, setEditStep] = useState(0);
  const [showEditStepErrors, setShowEditStepErrors] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    status: "DRAFT",
    startDate: "",
    endDateTime: "",
  });
  const [editLabels, setEditLabels] = useState([]);
  const [editDatasetIds, setEditDatasetIds] = useState([]);
  const [editGuidelines, setEditGuidelines] = useState([
    { title: "", contentMarkdown: "", attachmentUrl: "" },
  ]);
  const [editMembers, setEditMembers] = useState([
    { userId: "", role: "ANNOTATOR" },
  ]);
  const [activeTab, setActiveTab] = useState("overview");
  const isProjectActive = String(project?.status || "").toUpperCase() === "ACTIVE";

  const loadProjectData = useCallback(() => {
    dispatch(fetchProjectDetailRequest({ projectId }));
  }, [dispatch, projectId]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  useRealtimeRefresh({
    enabled: Boolean(projectId),
    topics: projectId
      ? [
          `/topic/projects/${projectId}/status`,
          `/topic/projects/${projectId}/tasks`,
        ]
      : [],
    debounceMs: 700,
    onRefresh: () => {
      loadProjectData();
    },
  });

  const formatDate = (d) => (d ? new Date(d).toLocaleString() : "-");
  const toInputDateTime = (d) => {
    if (!d) return "";
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const buildSnapshot = useCallback(
    (form, labels, datasetIds, guides, members) =>
      JSON.stringify({
        form: {
          ...form,
          name: form.name?.trim(),
          description: form.description?.trim(),
        },
        labels: labels.map((l) => ({
          id: l.id || null,
          schemaId: Number(l.schemaId),
          labelName: l.labelName?.trim() || "",
        })),
        datasetIds: datasetIds.map(String),
        guides: guides.map((g) => ({
          id: g.id || null,
          title: g.title?.trim() || "",
          contentMarkdown: g.contentMarkdown || "",
          attachmentUrl: g.attachmentUrl || "",
        })),
        members: members.map((m) => ({
          userId: String(m.userId || ""),
          role: m.role || "",
        })),
      }),
    []
  );

  const currentSnapshot = useMemo(
    () =>
      buildSnapshot(
        editForm,
        editLabels,
        editDatasetIds,
        editGuidelines,
        editMembers
      ),
    [
      buildSnapshot,
      editDatasetIds,
      editForm,
      editGuidelines,
      editLabels,
      editMembers,
    ]
  );

  const hasUnsavedChanges = useMemo(
    () =>
      openEditModal && initialSnapshot && currentSnapshot !== initialSnapshot,
    [currentSnapshot, initialSnapshot, openEditModal]
  );

  const [currentEditDateTime, setCurrentEditDateTime] = useState(() =>
    getCurrentProjectDateTimeValue()
  );
  const minEditEndDateTime = editForm.startDate
    ? getMinProjectEndDateTimeValue(editForm.startDate, currentEditDateTime)
    : "";

  const setEditStepAndHideErrors = useCallback((nextStep) => {
    setShowEditStepErrors(false);
    setEditStep(nextStep);
  }, []);

  const refreshEditDateConstraints = useCallback(
    (event) => {
      const nextCurrentDateTime = getCurrentProjectDateTimeValue();
      setCurrentEditDateTime(nextCurrentDateTime);

      if (!event?.currentTarget) return;

      if (event.currentTarget.name === "startDate") {
        event.currentTarget.min = nextCurrentDateTime;
        return;
      }

      if (event.currentTarget.name === "endDateTime") {
        event.currentTarget.min = editForm.startDate
          ? getMinProjectEndDateTimeValue(
              editForm.startDate,
              nextCurrentDateTime
            )
          : "";
      }
    },
    [editForm.startDate]
  );

  const handleEditStartDateChange = useCallback((e) => {
    const newStartDate = e.target.value;
    setEditForm((previousForm) => {
      if (!newStartDate) {
        return {
          ...previousForm,
          startDate: "",
          endDateTime: "",
        };
      }

      if (isProjectDateTimeBeforeCurrent(newStartDate)) {
        return previousForm;
      }

      if (
        previousForm.endDateTime &&
        !hasMinimumProjectDuration(newStartDate, previousForm.endDateTime)
      ) {
        return {
          ...previousForm,
          startDate: newStartDate,
          endDateTime: "",
        };
      }

      return {
        ...previousForm,
        startDate: newStartDate,
      };
    });
  }, []);

  const handleEditEndDateChange = useCallback(
    (e) => {
      const newEndDate = e.target.value;

      if (!newEndDate) {
        setEditForm((previousForm) => ({
          ...previousForm,
          endDateTime: "",
        }));
        return;
      }

      if (!editForm.startDate) return;
      if (isProjectDateTimeBeforeCurrent(newEndDate)) return;

      if (hasMinimumProjectDuration(editForm.startDate, newEndDate)) {
        setEditForm((previousForm) => ({
          ...previousForm,
          endDateTime: newEndDate,
        }));
      }
    },
    [editForm.startDate]
  );

  const getEditStepErrors = useCallback(
    (step) => {
      if (step === 0) {
        const errors = {};
        if (!editForm.name?.trim()) errors.name = "Project name is required.";
        if (!editForm.startDate) errors.startDate = "Start date is required.";
        if (!editForm.endDateTime) errors.endDateTime = "End date is required.";
        if (
          editForm.startDate &&
          isProjectDateTimeBeforeCurrent(editForm.startDate)
        ) {
          errors.startDate =
            "Start date cannot be earlier than the current date and time.";
        }
        if (
          editForm.endDateTime &&
          isProjectDateTimeBeforeCurrent(editForm.endDateTime)
        ) {
          errors.endDateTime =
            "End date cannot be earlier than the current date and time.";
        }
        if (editForm.startDate && editForm.endDateTime) {
          const start = new Date(editForm.startDate).getTime();
          const end = new Date(editForm.endDateTime).getTime();
          if (end <= start) {
            errors.dateRange = "End date must be later than start date.";
          } else if (
            !hasMinimumProjectDuration(editForm.startDate, editForm.endDateTime)
          ) {
            errors.dateRange = "Project duration must be at least 1 day.";
          }
        }
        return errors;
      }
      if (step === 1) {
        const errors = { labelNames: {}, duplicateLabelNames: {} };
        const map = {};
        editLabels.forEach((label, idx) => {
          const name = label.labelName?.trim() || "";
          if (!name) {
            errors.labelNames[idx] = "Label name is required.";
            return;
          }
          const key = `${label.schemaId}-${name.toLowerCase()}`;
          if (!map[key]) map[key] = [];
          map[key].push(idx);
        });
        Object.values(map).forEach((indexes) => {
          if (indexes.length > 1) {
            indexes.forEach((idx) => {
              errors.duplicateLabelNames[idx] =
                "Duplicate label name is not allowed in the same schema.";
            });
          }
        });
        return errors;
      }
      if (step === 2) {
        return editDatasetIds.length
          ? {}
          : { selectedDatasetIds: "Select at least one dataset." };
      }
      if (step === 3) {
        const errors = { guidelineTitles: {} };
        editGuidelines.forEach((g, idx) => {
          if (!g.title?.trim())
            errors.guidelineTitles[idx] = "Guideline title is required.";
        });
        if (Object.keys(errors.guidelineTitles).length) {
          errors.summary = "Complete all guideline titles before continuing.";
        }
        return errors;
      }
      if (step === 4) {
        const errors = { memberRows: {} };
        editMembers.forEach((m, idx) => {
          if (!m.userId)
            errors.memberRows[idx] = { userId: "User is required." };
        });
        const hasAnnotator = editMembers.some(
          (m) => m.userId && m.role === "ANNOTATOR"
        );
        const hasReviewer = editMembers.some(
          (m) => m.userId && m.role === "REVIEWER"
        );
        if (!hasAnnotator || !hasReviewer) {
          errors.summary =
            "At least one annotator and one reviewer are required.";
        }
        return errors;
      }
      return {};
    },
    [editDatasetIds, editForm, editGuidelines, editLabels, editMembers]
  );

  const editStepErrors = useMemo(
    () => getEditStepErrors(editStep),
    [editStep, getEditStepErrors]
  );
  const canGoNext = useMemo(
    () => !hasValidationErrors(editStepErrors),
    [editStepErrors]
  );

  const handleOpenEdit = () => {
    if (!project) return;
    if (isProjectActive) return;
    const form = {
      name: project.name || "",
      description: project.description || "",
      status: project.status || "DRAFT",
      startDate: toInputDateTime(project.startDate),
      endDateTime: toInputDateTime(project.endDate),
    };
    const labels = (schemas || []).flatMap((schema) =>
      (labelsMap[schema.id] || []).map((label) => ({
        id: label.id,
        schemaId: schema.id,
        labelName: label.labelName || "",
      }))
    );
    const datasetIds = (datasets || []).map((d) => String(d.id));
    const guides = (guidelines || []).length
      ? guidelines.map((g) => ({
          id: g.id,
          title: g.title || "",
          contentMarkdown: g.contentMarkdown || "",
          attachmentUrl: g.attachmentUrl || "",
        }))
      : [{ title: "", contentMarkdown: "", attachmentUrl: "" }];
    const members = (project.members || []).length
      ? project.members.map((m) => ({
          userId: String(m.userId || ""),
          role: m.role || "ANNOTATOR",
        }))
      : [{ userId: "", role: "ANNOTATOR" }];

    setEditForm(form);
    setEditLabels(labels);
    setEditDatasetIds(datasetIds);
    setEditGuidelines(guides);
    setEditMembers(members);
    setEditStep(0);
    setShowEditStepErrors(false);
    setInitialSnapshot(
      buildSnapshot(form, labels, datasetIds, guides, members)
    );
    dispatch(fetchWizardBootstrapRequest());
    setOpenDiscardEditModal(false);
    setOpenEditModal(true);
  };

  const handleCloseEdit = () => {
    if (updating) return;
    if (hasUnsavedChanges) {
      setOpenDiscardEditModal(true);
      return;
    }
    setOpenEditModal(false);
    setShowEditStepErrors(false);
    setOpenDiscardEditModal(false);
  };

  const handleKeepEditing = () => {
    setOpenDiscardEditModal(false);
  };

  const handleDiscardUnsavedAndCloseEdit = () => {
    if (updating) return;
    setOpenDiscardEditModal(false);
    setOpenEditModal(false);
    setShowEditStepErrors(false);
  };

  const addLabelForSchema = (schemaId) => {
    setEditLabels((prev) => [...prev, { id: null, schemaId, labelName: "" }]);
  };
  const updateLabelName = (index, labelName) => {
    setEditLabels((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, labelName } : item))
    );
  };
  const removeLabel = (index) => {
    setEditLabels((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveProject = () => {
    for (let step = 0; step <= 4; step += 1) {
      if (hasValidationErrors(getEditStepErrors(step))) {
        setEditStep(step);
        setShowEditStepErrors(true);
        toast.error("Please complete all required fields before saving.");
        return;
      }
    }
    const payload = {
      name: editForm.name.trim(),
      description: editForm.description?.trim() || "",
      status: editForm.status,
      startDate: normalizeInputDateTime(editForm.startDate),
      endDate: normalizeInputDateTime(editForm.endDateTime),
      datasetIds: editDatasetIds.map((id) => Number(id)),
      members: editMembers
        .filter((m) => m.userId)
        .map((m) => ({ userId: Number(m.userId), role: m.role })),
      labels: editLabels
        .filter((l) => l.labelName?.trim())
        .map((l) => ({
          ...(l.id ? { id: l.id } : {}),
          schemaId: Number(l.schemaId),
          labelName: l.labelName.trim(),
        })),
      guidelines: editGuidelines
        .filter((g) => g.title?.trim())
        .map((g) => ({
          ...(g.id ? { id: g.id } : {}),
          title: g.title.trim(),
          contentMarkdown: g.contentMarkdown || "",
          attachmentUrl: g.attachmentUrl || null,
        })),
    };

    setUpdating(true);
    dispatch(
      updateProjectRequest({
        projectId: project.id,
        payload,
        onSuccess: () => {
          toast.success("Project updated successfully.");
          setUpdating(false);
          setOpenEditModal(false);
          setOpenDiscardEditModal(false);
          setShowEditStepErrors(false);
          loadProjectData();
        },
        onError: (message) => {
          toast.error(message || "Unable to update project.");
          setUpdating(false);
        },
      })
    );
  };

  const handleDeleteProject = () => {
    setDeleting(true);
    dispatch(
      deleteProjectRequest({
        projectId,
        onSuccess: () => {
          toast.success("Project deleted successfully.");
          setDeleting(false);
          setOpenDeleteModal(false);
          navigate("/manager/projects", { replace: true });
        },
        onError: (message) => {
          toast.error(message || "Unable to delete project.");
          setDeleting(false);
          setOpenDeleteModal(false);
        },
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Project Detail
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            {detailLoading ? (
              <span className="block">
                <SkeletonBlock className="h-9 w-72 rounded-lg" />
              </span>
            ) : (
              project?.name || "-"
            )}
          </h1>
          <p className="text-sm text-slate-600">
            {detailLoading ? (
              <SkeletonBlock className="h-4 w-96 max-w-full" />
            ) : (
              project?.description || "-"
            )}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleOpenEdit}
            disabled={detailLoading || !project || isProjectActive}
            title={isProjectActive ? "Active projects cannot be edited." : ""}
            className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Edit project
          </button>
          <button
            onClick={() => setOpenDeleteModal(true)}
            className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
          >
            Delete project
          </button>
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
          >
            Back
          </button>
        </div>
      </div>

      {detailError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {detailError}
        </div>
      )}
      {detailLoading && <ProjectDetailLoadingSkeleton />}

      {!detailLoading && project && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab("overview")}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                activeTab === "overview"
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab("finalization")}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                activeTab === "finalization"
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              Finalization
            </button>
          </div>

          {activeTab === "overview" ? (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <h4 className="mb-2 text-sm font-semibold text-slate-800">
                    General Information
                  </h4>
                  <div className="space-y-1 text-sm text-slate-700">
                    <div>
                      <span className="font-semibold">Status: </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          statusColors[project.status] ||
                          "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold">Manager: </span>
                      {project.managerName || "-"}
                    </div>
                    <div>
                      <span className="font-semibold">Time: </span>
                      {formatDate(project.startDate)} -{" "}
                      {formatDate(project.endDate)}
                    </div>
                    <div>
                      <span className="font-semibold">Created at: </span>
                      {formatDate(project.createdAt)}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <h4 className="mb-2 text-sm font-semibold text-slate-800">
                    Members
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
                              {m.userName || `User #${m.userId}`}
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
                      <p className="text-xs text-slate-500">No members yet.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <h4 className="mb-2 text-sm font-semibold text-slate-800">
                    Guidelines
                  </h4>
                  {sectionErrors?.guidelines && (
                    <p className="mb-2 text-xs text-rose-600">
                      {sectionErrors.guidelines}
                    </p>
                  )}
                  <div className="space-y-2 text-sm text-slate-700">
                    {guidelines.length ? (
                      guidelines.map((g) => (
                        <div
                          key={g.id}
                          className="rounded-lg border border-slate-100 px-3 py-2"
                        >
                          <div className="font-semibold">{g.title}</div>
                          <div
                            className="mt-1 line-clamp-3 text-xs text-slate-600"
                            dangerouslySetInnerHTML={{
                              __html: DOMPurify.sanitize(
                                g.contentMarkdown || "-",
                              ),
                            }}
                          />
                          <button
                            onClick={() => setSelectedGuideline(g)}
                            className="mt-2 text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            View full
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">
                        No guidelines yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Label Schemas & Labels
                    </h4>
                    <span className="text-xs text-slate-500">
                      {schemas.length} schemas
                    </span>
                  </div>
                  {sectionErrors?.labels && (
                    <p className="mb-2 text-xs text-rose-600">
                      {sectionErrors.labels}
                    </p>
                  )}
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
                            <p className="mt-1 text-xs text-slate-500">
                              No labels yet.
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">
                        No label schemas yet.
                      </p>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Datasets
                    </h4>
                    <span className="text-xs text-slate-500">
                      {datasets.length} datasets
                    </span>
                  </div>
                  {sectionErrors?.datasets && (
                    <p className="mb-2 text-xs text-rose-600">
                      {sectionErrors.datasets}
                    </p>
                  )}
                  <div className="space-y-3 text-sm text-slate-700">
                    {datasets.length ? (
                      datasets.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                        >
                          <div>
                            <div className="font-semibold">{d.name}</div>
                          </div>
                          <button
                            onClick={() => setSelectedDataset(d)}
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            View details
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">No datasets yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <ProjectFinalizationPanel
              projectId={projectId}
              onFinalized={() => {
                loadProjectData();
              }}
            />
          )}
        </>
      )}

      {selectedDataset && (
        <DatasetDetails
          key={selectedDataset.id}
          projectId={projectId}
          dataset={selectedDataset}
          onClose={() => setSelectedDataset(null)}
        />
      )}

      {openEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-5xl rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Update project
              </h3>
              <button
                onClick={handleCloseEdit}
                disabled={updating}
                className="text-sm font-semibold text-slate-600 hover:text-slate-800 disabled:opacity-50"
              >
                Close
              </button>
            </div>
            <div className="space-y-5 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                {editStepTitles.map((title, idx) => (
                  <button
                    key={title}
                    onClick={() => setEditStepAndHideErrors(idx)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      editStep === idx
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {idx + 1}. {title}
                  </button>
                ))}
              </div>

              {editStep === 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">
                      Project name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, name: e.target.value }))
                      }
                      className={`rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
                        showEditStepErrors && editStepErrors?.name
                          ? "border-rose-300 focus:ring-rose-300"
                          : "border-slate-200 focus:ring-indigo-400"
                      }`}
                    />
                    {showEditStepErrors && editStepErrors?.name && (
                      <p className="text-xs text-rose-600">
                        {editStepErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">
                      Description
                    </label>
                    <textarea
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      rows={3}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">
                      Status
                    </label>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                          statusColors[editForm.status] ||
                          "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {editForm.status}
                      </span>
                      <p className="mt-2 text-xs text-slate-500">
                        Project status is managed by the system and cannot be
                        changed here.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">
                      Start date
                    </label>
                    <input
                      name="startDate"
                      type="datetime-local"
                      value={editForm.startDate}
                      min={currentEditDateTime}
                      onFocus={refreshEditDateConstraints}
                      onClick={refreshEditDateConstraints}
                      onChange={handleEditStartDateChange}
                      className={`rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
                        showEditStepErrors && editStepErrors?.startDate
                          ? "border-rose-300 focus:ring-rose-300"
                          : "border-slate-200 focus:ring-indigo-400"
                      }`}
                    />
                    {showEditStepErrors && editStepErrors?.startDate && (
                      <p className="text-xs text-rose-600">
                        {editStepErrors.startDate}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">
                      End date
                    </label>
                    <input
                      name="endDateTime"
                      type="datetime-local"
                      value={editForm.endDateTime}
                      min={minEditEndDateTime}
                      disabled={!editForm.startDate}
                      onFocus={refreshEditDateConstraints}
                      onClick={refreshEditDateConstraints}
                      onChange={handleEditEndDateChange}
                      className={`rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 ${
                        showEditStepErrors &&
                        (editStepErrors?.endDateTime ||
                          editStepErrors?.dateRange)
                          ? "border-rose-300 focus:ring-rose-300"
                          : "border-slate-200 focus:ring-indigo-400"
                      }`}
                    />
                    {showEditStepErrors && editStepErrors?.endDateTime && (
                      <p className="text-xs text-rose-600">
                        {editStepErrors.endDateTime}
                      </p>
                    )}
                    {showEditStepErrors && editStepErrors?.dateRange && (
                      <p className="text-xs text-rose-600">
                        {editStepErrors.dateRange}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {editStep === 1 && (
                <div className="space-y-3">
                  {!schemas.length && (
                    <p className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 text-sm text-slate-500">
                      No label schema found for this project.
                    </p>
                  )}
                  {schemas.map((schema) => {
                    const schemaLabels = editLabels
                      .map((l, i) => ({ ...l, _index: i }))
                      .filter((l) => String(l.schemaId) === String(schema.id));
                    return (
                      <div
                        key={schema.id}
                        className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {schema.schemaName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {schema.annotationType}
                            </p>
                          </div>
                          <button
                            onClick={() => addLabelForSchema(schema.id)}
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            + Add label
                          </button>
                        </div>
                        {schemaLabels.map((label) => (
                          <div
                            key={label.id || `new-${label._index}`}
                            className="flex items-center gap-3"
                          >
                            <div className="flex-1">
                              <input
                                value={label.labelName}
                                onChange={(e) =>
                                  updateLabelName(label._index, e.target.value)
                                }
                                className={`w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
                                  showEditStepErrors &&
                                  (editStepErrors?.labelNames?.[label._index] ||
                                    editStepErrors?.duplicateLabelNames?.[
                                      label._index
                                    ])
                                    ? "border-rose-300 focus:ring-rose-300"
                                    : "border-slate-200 focus:ring-indigo-400"
                                }`}
                                placeholder="Label name"
                              />
                              {showEditStepErrors &&
                                editStepErrors?.labelNames?.[label._index] && (
                                  <p className="mt-1 text-xs text-rose-600">
                                    {editStepErrors.labelNames[label._index]}
                                  </p>
                                )}
                              {showEditStepErrors &&
                                editStepErrors?.duplicateLabelNames?.[
                                  label._index
                                ] && (
                                  <p className="mt-1 text-xs text-rose-600">
                                    {
                                      editStepErrors.duplicateLabelNames[
                                        label._index
                                      ]
                                    }
                                  </p>
                                )}
                            </div>
                            <button
                              onClick={() => removeLabel(label._index)}
                              className="text-xs font-semibold text-rose-600 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}

              {editStep === 2 && (
                <Step3Dataset
                  availableDatasets={availableDatasets}
                  selectedDatasetIds={editDatasetIds}
                  setSelectedDatasetIds={setEditDatasetIds}
                  loadingDatasets={wizardLoading}
                  datasetError={wizardError}
                  errors={editStepErrors}
                  showErrors={showEditStepErrors}
                />
              )}
              {editStep === 3 && (
                <Step4Guideline
                  guidelines={editGuidelines}
                  setGuidelines={setEditGuidelines}
                  errors={editStepErrors}
                  showErrors={showEditStepErrors}
                />
              )}
              {editStep === 4 && (
                <Step5Members
                  members={editMembers}
                  setMembers={setEditMembers}
                  assignableUsers={assignableUsers}
                  loadingUsers={wizardLoading}
                  userError={wizardError}
                  errors={editStepErrors}
                  showErrors={showEditStepErrors}
                  enableSearch={false}
                />
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-3">
              <button
                onClick={handleCloseEdit}
                disabled={updating}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              {editStep > 0 && (
                <button
                  onClick={() =>
                    setEditStepAndHideErrors((currentStep) =>
                      Math.max(currentStep - 1, 0)
                    )
                  }
                  disabled={updating}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50"
                >
                  Back
                </button>
              )}
              {editStep < editStepTitles.length - 1 && (
                <button
                  onClick={() => {
                    if (!canGoNext) {
                      setShowEditStepErrors(true);
                      return;
                    }
                    setEditStepAndHideErrors((currentStep) =>
                      Math.min(currentStep + 1, editStepTitles.length - 1)
                    );
                  }}
                  disabled={updating}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  Next
                </button>
              )}
              <button
                onClick={handleSaveProject}
                disabled={updating}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {updating ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {openDiscardEditModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Discard unsaved changes?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Discard unsaved changes and close this update dialog?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={handleKeepEditing}
                disabled={updating}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Keep editing
              </button>
              <button
                onClick={handleDiscardUnsavedAndCloseEdit}
                disabled={updating}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Discard and close
              </button>
            </div>
          </div>
        </div>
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
                Close
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
              <div
                className="prose prose-sm max-w-none text-slate-700"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(
                    selectedGuideline.contentMarkdown || "-"
                  ),
                }}
              />
            </div>
            <div className="flex justify-end border-t border-slate-100 px-5 py-3">
              <button
                onClick={() => setSelectedGuideline(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {openDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">
              Confirm project deletion
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete project{" "}
              <span className="font-semibold">{project?.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setOpenDeleteModal(false)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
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

export default ManagerProjectsDetailPage;
