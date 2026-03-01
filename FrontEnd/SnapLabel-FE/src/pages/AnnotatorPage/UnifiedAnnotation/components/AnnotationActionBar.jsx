import React from "react";

/**
 * Thanh hành động phía dưới: chỉ số ảnh, nút Xóa lựa chọn, nút Nộp.
 * Props: currentIndex, totalCount, annotationType, isAllDone, onClear, onSubmit
 */
function AnnotationActionBar({
  currentIndex,
  totalCount,
  annotationType,
  isAllDone,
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
            disabled={!isAllDone}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              !isAllDone
                ? `Hoàn thành tất cả ${totalCount} ảnh rồi mới nộp được`
                : "Nộp toàn bộ"
            }
          >
            Nộp
          </button>
        </div>
      </div>
      {!isAllDone && (
        <p className="text-xs text-gray-400 text-right mt-1">
          Cần hoàn thành tất cả {totalCount} ảnh trước khi nộp
        </p>
      )}
    </div>
  );
}

export default AnnotationActionBar;
