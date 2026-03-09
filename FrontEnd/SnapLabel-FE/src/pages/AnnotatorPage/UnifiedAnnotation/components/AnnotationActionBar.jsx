import React from "react";

/**
 * Thanh hành động phía below: chỉ số ảnh, nút Clear selection, nút Submit.
 * Props: currentIndex, totalCount, annotationType, isAllDone, onClear, onSubmit
 */
function AnnotationActionBar({
  currentIndex,
  totalCount,
  annotationType,
  isAllDone,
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
              disabled={!isAllDone || submitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              title={
                !isAllDone
                  ? `Complete all ${totalCount} images before submitting`
                  : "Submit all"
              }
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        )}
      </div>
      {!readOnly && !isAllDone && (
        <p className="text-xs text-gray-400 text-right mt-1">
          You need to complete all {totalCount} images before submitting
        </p>
      )}
    </div>
  );
}

export default AnnotationActionBar;
