import React from "react";

/**
 * Thanh hành động phía dưới: chỉ số ảnh, nút Xóa lựa chọn, nút Nộp & Tiếp theo.
 * Props: currentIndex, totalCount, annotationType, onClear, onSubmit
 */
function AnnotationActionBar({
  currentIndex,
  totalCount,
  annotationType,
  onClear,
  onSubmit,
}) {
  return (
    <div className="border-t border-gray-200 px-6 py-4">
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">
          Ảnh {currentIndex + 1} / {totalCount}
        </span>
        <div className="flex space-x-3">
          {annotationType === "classification" && (
            <button
              onClick={onClear}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Xóa lựa chọn
            </button>
          )}
          <button
            onClick={onSubmit}
            disabled={!annotationType}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Nộp &amp; Tiếp theo
          </button>
        </div>
      </div>
    </div>
  );
}

export default AnnotationActionBar;
