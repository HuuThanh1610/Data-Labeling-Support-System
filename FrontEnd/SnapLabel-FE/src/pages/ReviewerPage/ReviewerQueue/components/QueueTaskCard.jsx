import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const STATUS_LABEL = {
  pending: { text: "Pending", cls: "bg-sky-100 text-sky-700" },
  in_progress: { text: "In progress", cls: "bg-amber-100 text-amber-700" },
  waiting_relabel: {
    text: "Waiting relabel",
    cls: "bg-orange-100 text-orange-700",
  },
  completed: { text: "Completed", cls: "bg-emerald-100 text-emerald-700" },
  overdue: { text: "Overdue", cls: "bg-rose-100 text-rose-700" },
};

function QueueTaskCard({
  task,
  allowViewDetailWhenNoPending = false,
  readOnlyDetail = false,
  backTo = "/reviewer/queue",
  isHighlighted = false,
  cardId = "",
}) {
  const navigate = useNavigate();
  const displayStatus = task.isOverdue ? "overdue" : task.status;
  const [starting, setStarting] = useState(false);
  const rawStatus = String(task.rawStatus || "").toUpperCase();
  const isPendingReview = rawStatus === "PENDING_REVIEW";
  const isWaitingRelabel =
    rawStatus === "WAITING_RELABEL_RESULT" || task.status === "waiting_relabel";
  const isInProgress = rawStatus === "IN_PROGRESS" || task.status === "in_progress";
  const canOpenReviewDetail =
    Boolean(task.reviewTaskId) &&
    (allowViewDetailWhenNoPending || task.status === "pending" || isInProgress);

  const openReviewDetail = () => {
    if (!canOpenReviewDetail || starting) return;
    if (!task.reviewTaskId) {
      toast.error("Missing reviewTaskId for this task");
      return;
    }

    setStarting(true);
    const detailPath = `/reviewer/review/task/${task.reviewTaskId}`;

    navigate(detailPath, {
      state: {
        projectId: task.projectId ?? null,
        projectName: task.projectName,
        reviewTaskId: task.reviewTaskId,
        taskStatus: task.status ?? null,
        taskRawStatus: task.rawStatus ?? null,
        annotatorTaskStatus: task.rawAnnotatorTaskStatus ?? null,
        startDate: readOnlyDetail ? null : task.assignedDate ?? null,
        dueDate: readOnlyDetail ? null : task.dueDate ?? null,
        annotatorTaskId: task.annotatorTaskId,
        annotations: task.annotationItems || [],
        shouldMarkInProgress: !readOnlyDetail && isPendingReview,
        readOnly: readOnlyDetail,
        backTo,
      },
    });
  };

  const openGuideline = () => {
    if (!task.projectId) return;
    navigate(`/reviewer/guidelines/${task.projectId}`, {
      state: { projectName: task.projectName },
    });
  };

  return (
    <div
      id={cardId || undefined}
      className={`bg-white rounded-xl p-5 shadow-sm border border-slate-100 transition-all ${
        isHighlighted
          ? "ring-2 ring-amber-400 bg-amber-50/30 animate-pulse"
          : "hover:shadow-md"
      }`}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap md:flex-nowrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-slate-800">{task.projectName}</h3>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                STATUS_LABEL[displayStatus]?.cls || "bg-slate-100 text-slate-700"
              }`}
            >
              {STATUS_LABEL[displayStatus]?.text || "Unknown"}
            </span>
          </div>

          <p className="text-sm text-slate-500 mb-3">
            Annotator: {task.annotatorNamesText} | Assigned: {task.submittedAt} | Due:{" "}
            {task.dueAt}
          </p>

          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1 bg-slate-100 rounded-full h-2">
              <div
                className="bg-violet-500 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.round(task.progressPercent || 0)}%`,
                }}
              />
            </div>
            <span className="text-xs text-slate-500 min-w-fit">
              {task.reviewedCount}/{task.totalCount} reviewed ({Math.round(task.progressPercent || 0)}%)
            </span>
          </div>

          <div className="flex gap-4 text-xs text-slate-500 mb-4">
            <span className="text-amber-700 font-medium">
              {task.needReviewCount} pending
            </span>
            <span className="text-emerald-600 font-medium">
              {task.approvedCount} approved
            </span>
            <span className="text-rose-600 font-medium">
              {task.rejectedCount} rejected
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={openReviewDetail}
              disabled={!canOpenReviewDetail || starting}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                !canOpenReviewDetail || starting
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-violet-600 hover:bg-violet-700 text-white"
              }`}
            >
              {starting
                ? "Opening..."
                : readOnlyDetail
                  ? "View detail"
                  : isWaitingRelabel
                    ? "Waiting relabel submit"
                  : isPendingReview
                    ? "Start review"
                  : isInProgress
                    ? "Continue review"
                    : "Open review"}
            </button>
            <button
              onClick={openGuideline}
              disabled={!task.projectId}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                task.projectId
                  ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
            >
              Guideline
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

export default QueueTaskCard;
