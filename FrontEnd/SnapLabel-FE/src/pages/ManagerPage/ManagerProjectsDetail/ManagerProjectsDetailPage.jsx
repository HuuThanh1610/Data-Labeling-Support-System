import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import DOMPurify from "dompurify";
import {
  deleteProjectRequest,
  fetchProjectDetailRequest,
  fetchWizardBootstrapRequest,
  updateProjectRequest,
} from "../../../feature/project/projectSlice";
import { normalizeInputDateTime } from "../../../util/format";
import DatasetDetails from "./components/DatasetDetails";
import Step3Dataset from "../ManagerProjects/components/ProjectWizardModal/components/Step3Dataset";
import Step4Guideline from "../ManagerProjects/components/ProjectWizardModal/components/Step4Guideline";
import Step5Members from "../ManagerProjects/components/ProjectWizardModal/components/Step5Members";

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
  } =
    useSelector((state) => state.project.projectDetail);
  const {
    assignableUsers,
    availableDatasets,
    loading: wizardLoading,
    error: wizardError,
  } = useSelector((state) => state.project.wizard);

  const [selectedDataset, setSelectedDataset] = useState(null);
  const [selectedGuideline, setSelectedGuideline] = useState(null);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [editStep, setEditStep] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    status: "DRAFT",
    startDate: "",
    endDateTime: "",
  });
  const [editDatasetIds, setEditDatasetIds] = useState([]);
  const [editGuidelines, setEditGuidelines] = useState([
    { title: "", contentMarkdown: "", attachmentUrl: "" },
  ]);
  const [editMembers, setEditMembers] = useState([{ userId: "", role: "ANNOTATOR" }]);
  const [editLabels, setEditLabels] = useState([]);

  const loadProjectData = useCallback(async () => {
    dispatch(fetchProjectDetailRequest({ projectId }));
  }, [dispatch, projectId]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  const formatDate = (d) => (d ? new Date(d).toLocaleString() : "-");
  const toInputDateTime = (d) => {
    if (!d) return "";
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };
  const addLabelForSchema = (schemaId) => {
    setEditLabels((prev) => [
      ...prev,
      {
        id: null,
        schemaId,
        labelName: "",
        colorCode: null,
        shortcutKey: null,
      },
    ]);
  };

  const updateLabelName = (index, labelName) => {
    setEditLabels((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, labelName } : item)),
    );
  };

  const removeUnsavedLabel = (index) => {
    setEditLabels((prev) =>
      prev.filter((item, idx) => !(idx === index && !item.id)),
    );
  };

  const handleOpenEditModal = () => {
    if (!project) return;
    const initialLabels = (schemas || []).flatMap((schema) =>
      (labelsMap?.[schema.id] || []).map((label) => ({
        id: label.id,
        schemaId: schema.id,
        labelName: label.labelName || "",
        colorCode: label.colorCode ?? null,
        shortcutKey: label.shortcutKey ?? null,
      })),
    );
    const initialGuidelines = (guidelines || []).length
      ? (guidelines || []).map((guide) => ({
          id: guide.id,
          title: guide.title || "",
          contentMarkdown: guide.contentMarkdown || "",
          attachmentUrl: guide.attachmentUrl || "",
        }))
      : [{ title: "", contentMarkdown: "", attachmentUrl: "" }];
    const initialMembers = (project.members || []).length
      ? (project.members || []).map((member) => ({
          userId: String(member.userId || ""),
          role: member.role || "ANNOTATOR",
        }))
      : [{ userId: "", role: "ANNOTATOR" }];

    setEditForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "DRAFT",
      startDate: toInputDateTime(project.startDate),
      endDateTime: toInputDateTime(project.endDate),
    });
    setEditDatasetIds((datasets || []).map((dataset) => String(dataset.id)));
    setEditGuidelines(initialGuidelines);
    setEditMembers(initialMembers);
    setEditLabels(initialLabels);
    setEditStep(0);
    dispatch(fetchWizardBootstrapRequest());
    setOpenEditModal(true);
  };

  const handleUpdateProject = () => {
    if (!project?.id) return;
    if (!editForm.name?.trim()) {
      toast.error("Project name is required");
      return;
    }
    const hasAnnotator = editMembers.some(
      (member) => member.userId && member.role === "ANNOTATOR",
    );
    const hasReviewer = editMembers.some(
      (member) => member.userId && member.role === "REVIEWER",
    );
    if (!hasAnnotator || !hasReviewer) {
      toast.error("Project must include at least 1 annotator and 1 reviewer");
      return;
    }

    const membersPayload = editMembers
      .filter((member) => member.userId && member.role)
      .map((member) => ({
        userId: Number(member.userId),
        role: member.role,
      }));
    const labelsPayload = editLabels
      .filter((label) => label.labelName?.trim())
      .map((label) => {
        const payload = {
          schemaId: Number(label.schemaId),
          labelName: label.labelName.trim(),
          colorCode: label.colorCode ?? null,
          shortcutKey: label.shortcutKey ?? null,
        };
        if (label.id) payload.id = label.id;
        return payload;
      });
    const guidelinesPayload = editGuidelines
      .filter((guide) => guide.title?.trim())
      .map((guide) => {
        const payload = {
          title: guide.title.trim(),
          contentMarkdown: guide.contentMarkdown || "",
          attachmentUrl: guide.attachmentUrl || null,
        };
        if (guide.id) payload.id = guide.id;
        return payload;
      });

    setUpdating(true);
    dispatch(
      updateProjectRequest({
        projectId: project.id,
        payload: {
          name: editForm.name.trim(),
          description: editForm.description?.trim() || "",
          status: editForm.status,
          startDate: normalizeInputDateTime(editForm.startDate),
          endDate: normalizeInputDateTime(editForm.endDateTime),
          datasetIds: editDatasetIds.map((id) => Number(id)),
          members: membersPayload,
          labels: labelsPayload,
          guidelines: guidelinesPayload,
        },
        onSuccess: () => {
          toast.success("Project updated successfully");
          setUpdating(false);
          setOpenEditModal(false);
          loadProjectData();
        },
        onError: (message) => {
          toast.error(message || "Unable to update project");
          setUpdating(false);
        },
      }),
    );
  };

  const canGoNext = (() => {
    if (editStep === 0) {
      return !!editForm.name?.trim() && !!editForm.status;
    }
    if (editStep === 1) {
      return editLabels.every((label) => !label.labelName || label.labelName.trim());
    }
    if (editStep === 2) {
      return editDatasetIds.length > 0;
    }
    if (editStep === 3) {
      return editGuidelines.every((guide) => guide.title?.trim());
    }
    if (editStep === 4) {
      const hasAnnotator = editMembers.some(
        (member) => member.userId && member.role === "ANNOTATOR",
      );
      const hasReviewer = editMembers.some(
        (member) => member.userId && member.role === "REVIEWER",
      );
      return (
        editMembers.length > 0 &&
        editMembers.every((member) => member.userId && member.role) &&
        hasAnnotator &&
        hasReviewer
      );
    }
    return true;
  })();

  const handleDeleteProject = async () => {
    setDeleting(true);
    dispatch(
      deleteProjectRequest({
        projectId,
        onSuccess: () => {
          toast.success("Project deleted successfully");
          setDeleting(false);
          setOpenDeleteModal(false);
          navigate("/manager/projects", { replace: true });
        },
        onError: (message) => {
          toast.error(message || "Unable to delete project");
          setDeleting(false);
          setOpenDeleteModal(false);
        },
      }),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Project Detail</p>
          <h1 className="text-3xl font-semibold text-slate-900">{project?.name || "Loading..."}</h1>
          <p className="text-sm text-slate-600">{project?.description || "-"}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleOpenEditModal}
            className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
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
            {"<- Back"}
          </button>
        </div>
      </div>

      {detailError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {detailError}
        </div>
      )}

      {detailLoading && (
        <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          Loading data...
        </div>
      )}

      {!detailLoading && project && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">General Information</h4>
              <div className="space-y-1 text-sm text-slate-700">
                <div>
                  <span className="font-semibold">Status: </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusColors[project.status] || "bg-slate-50 text-slate-700 border-slate-200"}`}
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
                  {formatDate(project.startDate)} - {formatDate(project.endDate)}
                </div>
                <div>
                  <span className="font-semibold">Created at: </span>
                  {formatDate(project.createdAt)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Members</h4>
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
                  <p className="text-xs text-slate-500">No members yet</p>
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
                        className="mt-2 text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        View full
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No guidelines yet</p>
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
                        <p className="text-xs text-slate-500 mt-1">No labels yet</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No label schemas yet</p>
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
                        className="text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        View details
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No datasets yet</p>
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

      {openEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-5xl rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-900">Update project</h3>
              <button
                onClick={() => setOpenEditModal(false)}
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
                    onClick={() => setEditStep(idx)}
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
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                      placeholder="Project name"
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">Description</label>
                    <textarea
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, description: e.target.value }))
                      }
                      rows={3}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                      placeholder="Project description"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">Status</label>
                    <select
                      value={editForm.status}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, status: e.target.value }))
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">Start date</label>
                    <input
                      type="datetime-local"
                      value={editForm.startDate}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, startDate: e.target.value }))
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-700">End date</label>
                    <input
                      type="datetime-local"
                      value={editForm.endDateTime}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, endDateTime: e.target.value }))
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {editStep === 1 && (
                <div className="space-y-3">
                  {schemas.length ? (
                    schemas.map((schema) => {
                      const schemaLabels = editLabels
                        .map((label, idx) => ({ ...label, _index: idx }))
                        .filter(
                          (label) =>
                            String(label.schemaId) === String(schema.id),
                        );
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
                          {schemaLabels.length ? (
                            <div className="space-y-2">
                              {schemaLabels.map((label) => (
                                <div
                                  key={label.id || `new-${label._index}`}
                                  className="flex items-center gap-3"
                                >
                                  <input
                                    value={label.labelName}
                                    onChange={(e) =>
                                      updateLabelName(label._index, e.target.value)
                                    }
                                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                                    placeholder="Label name"
                                  />
                                  {!label.id && (
                                    <button
                                      onClick={() => removeUnsavedLabel(label._index)}
                                      className="text-xs font-semibold text-rose-600 hover:underline"
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">
                              No labels yet
                            </p>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 text-sm text-slate-500">
                      No label schema in this project, so labels cannot be updated here.
                    </p>
                  )}
                </div>
              )}

              {editStep === 2 && (
                <Step3Dataset
                  availableDatasets={availableDatasets}
                  selectedDatasetIds={editDatasetIds}
                  setSelectedDatasetIds={setEditDatasetIds}
                  loadingDatasets={wizardLoading}
                  datasetError={wizardError}
                />
              )}

              {editStep === 3 && (
                <Step4Guideline
                  guidelines={editGuidelines}
                  setGuidelines={setEditGuidelines}
                />
              )}

              {editStep === 4 && (
                <Step5Members
                  members={editMembers}
                  setMembers={setEditMembers}
                  assignableUsers={assignableUsers}
                  loadingUsers={wizardLoading}
                  userError={wizardError}
                />
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-3">
              <button
                onClick={() => setOpenEditModal(false)}
                disabled={updating}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              {editStep > 0 && (
                <button
                  onClick={() => setEditStep((prev) => Math.max(prev - 1, 0))}
                  disabled={updating}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50"
                >
                  Back
                </button>
              )}
              {editStep < editStepTitles.length - 1 && (
                <button
                  onClick={() =>
                    setEditStep((prev) =>
                      Math.min(prev + 1, editStepTitles.length - 1),
                    )
                  }
                  disabled={!canGoNext || updating}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  Next
                </button>
              )}
              <button
                onClick={handleUpdateProject}
                disabled={updating || !canGoNext}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {updating ? "Saving..." : "Save changes"}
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
                  __html: DOMPurify.sanitize(selectedGuideline.contentMarkdown || "-"),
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
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-lg p-5">
            <h3 className="text-lg font-semibold text-slate-900">Confirm project deletion</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete project <span className="font-semibold">{project?.name}</span>?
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


