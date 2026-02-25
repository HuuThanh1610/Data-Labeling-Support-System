import React from "react";
import { useNavigate } from "react-router-dom";

/**
 * Top header: nút quay lại, tên task, progress bar.
 * Props: taskId, annotatedCount, totalCount, progress
 */
function AnnotationPageHeader({
  taskId,
  annotatedCount,
  totalCount,
  progress,
}) {
  const navigate = useNavigate();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate("/annotator/tasks")}
            className="text-gray-600 hover:text-gray-900"
          >
            ← Quay lại danh sách task
          </button>
          <h1 className="text-xl font-semibold text-gray-900">
            Task gán nhãn #{taskId}
          </h1>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            Đã gán nhãn: {annotatedCount}/{totalCount} ảnh
          </span>
          <div className="w-48 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export default AnnotationPageHeader;
