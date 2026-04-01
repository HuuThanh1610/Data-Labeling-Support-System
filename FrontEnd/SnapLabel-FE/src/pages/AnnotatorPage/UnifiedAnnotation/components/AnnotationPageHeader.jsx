import React from "react";
import { useNavigate } from "react-router-dom";

/**
 * Header đầu trang annotate:
 * - Nút quay lại theo ngữ cảnh (tasks/history/relabel)
 * - Tiêu đề task hiện tại
 * - Thanh tiến độ số ảnh đã annotate
 */
function AnnotationPageHeader({
  taskId,
  annotatedCount,
  totalCount,
  progress,
  readOnly = false,
  backTarget = null,
}) {
  const navigate = useNavigate();
  const resolvedBackTarget = backTarget || (readOnly ? "history" : "tasks");
  const backPath =
    resolvedBackTarget === "history"
      ? "/annotator/tasks/history"
      : resolvedBackTarget === "relabel"
        ? "/annotator/relabel"
        : "/annotator/tasks";
  const backText =
    resolvedBackTarget === "history"
      ? "Back to task history"
      : resolvedBackTarget === "relabel"
        ? "Back to relabel tasks"
        : "Back to task list";
  const pageTitle = readOnly
    ? resolvedBackTarget === "history"
      ? "Review task"
      : "Task detail"
    : resolvedBackTarget === "relabel"
      ? "Re-label task"
      : "Annotation task";

  return (
    <header className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(backPath)}
            className="text-gray-600 hover:text-gray-900"
          >
            ← {backText}
          </button>
          <h1 className="text-xl font-semibold text-gray-900">{pageTitle} #{taskId}</h1>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            Annotated: {annotatedCount}/{totalCount} images
          </span>
          <div className="h-2 w-48 rounded-full bg-gray-200">
            <div
              className="h-2 rounded-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export default AnnotationPageHeader;
