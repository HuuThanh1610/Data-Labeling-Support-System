import React from "react";
import AnnotationPageHeader from "./AnnotationPageHeader";

export const UnifiedAnnotationLoadingState = () => (
  <div className="flex items-center justify-center h-screen">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto" />
      <p className="mt-4 text-gray-600">Loading annotation data...</p>
    </div>
  </div>
);

export const UnifiedAnnotationErrorState = ({ apiError }) => (
  <div className="flex items-center justify-center h-screen">
    <div className="text-center">
      <p className="text-rose-500 text-lg font-medium">Failed to load data</p>
      <p className="text-gray-500 mt-2">{apiError}</p>
    </div>
  </div>
);

export const UnifiedAnnotationReadOnlyEmptyState = ({ taskId, backTarget }) => (
  <div className="h-screen bg-gray-50 flex flex-col">
    <AnnotationPageHeader
      taskId={taskId}
      annotatedCount={0}
      totalCount={0}
      progress={0}
      readOnly
      backTarget={backTarget}
    />
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <p className="text-slate-700 text-lg font-medium">
          No annotations found for this task view
        </p>
        <p className="text-slate-500 mt-2">
          Please check another task in{" "}
          {backTarget === "history"
            ? "history"
            : backTarget === "relabel"
              ? "relabel queue"
              : "task list"}
          .
        </p>
      </div>
    </div>
  </div>
);

export const UnifiedAnnotationNoCurrentItemState = ({
  taskId,
  readOnly,
  backTarget,
}) => (
  <div className="h-screen bg-gray-50 flex flex-col">
    <AnnotationPageHeader
      taskId={taskId}
      annotatedCount={0}
      totalCount={0}
      progress={0}
      readOnly={readOnly}
      backTarget={backTarget}
    />
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <p className="text-slate-700 text-lg font-medium">
          No data items available for this task
        </p>
        <p className="text-slate-500 mt-2">
          Please go back to task list and try again.
        </p>
      </div>
    </div>
  </div>
);
