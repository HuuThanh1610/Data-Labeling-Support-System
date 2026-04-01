import React from "react";

/**
 * Thanh hành động phía dưới:
 * - Hiển thị vị trí ảnh hiện tại
 * - Nút xóa label đã chọn (classification)
 * - Nút submit toàn bộ annotation
 */
function AnnotationActionBar({
  currentIndex,
  totalCount,
  annotationType,
  onClear,
  onSubmit,
  readOnly,
  submitting = false,
}) {
  return (
    <div className="border-t border-gray-200 px-6 py-4">
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">
          Image {currentIndex + 1} / {totalCount}
        </span>
        {!readOnly && (
          <div className="flex space-x-3">
            {annotationType === "classification" && (
              <button
                onClick={onClear}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                Clear selection
              </button>
            )}
            <button
              onClick={onSubmit}
              disabled={submitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              title="Submit all"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AnnotationActionBar;
