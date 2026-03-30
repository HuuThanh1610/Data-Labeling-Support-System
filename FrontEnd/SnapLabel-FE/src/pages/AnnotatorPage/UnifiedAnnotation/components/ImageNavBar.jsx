import React from "react";

/**
 * Thanh điều hướng: tên file hiện tại + nút Trước / Tiếp.
 * Props: filename, currentIndex, totalCount, onPrevious, onNext
 */
function ImageNavBar({
  filename,
  currentIndex,
  totalCount,
  onPrevious,
  onNext,
}) {
  return (
    <div className="border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">{filename}</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={onPrevious}
            disabled={currentIndex === 0}
            className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>
          <button
            onClick={onNext}
            disabled={currentIndex === totalCount - 1}
            className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImageNavBar;
