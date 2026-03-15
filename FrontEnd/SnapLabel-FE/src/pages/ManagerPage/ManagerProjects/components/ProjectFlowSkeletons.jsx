import React from "react";

export const SkeletonBlock = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-md bg-slate-200/80 ${className}`.trim()}
  />
);

export const ProjectTableLoadingRows = ({ rowCount = 6 }) => {
  const columnWidths = ["w-40", "w-28", "w-20", "w-full max-w-[20rem]", "w-36"];

  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <tr
          key={`project-table-skeleton-${rowIndex}`}
          className="border-b border-slate-100 last:border-b-0"
        >
          {columnWidths.map((width, colIndex) => (
            <td
              key={`project-table-skeleton-${rowIndex}-${colIndex}`}
              className="px-4 py-3"
            >
              <SkeletonBlock className={`h-4 ${width}`} />
            </td>
          ))}
          <td className="px-4 py-3">
            <div className="flex gap-2">
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
};

export const ProjectDetailLoadingSkeleton = () => (
  <div className="space-y-4" aria-hidden="true">
    <div className="grid gap-4 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, cardIndex) => (
        <div
          key={`project-detail-top-skeleton-${cardIndex}`}
          className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm"
        >
          <SkeletonBlock className="mb-3 h-4 w-36" />
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-4 w-52" />
            <SkeletonBlock className="h-4 w-44" />
          </div>
        </div>
      ))}
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 2 }).map((_, sectionIndex) => (
        <div
          key={`project-detail-bottom-skeleton-${sectionIndex}`}
          className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <SkeletonBlock className="h-4 w-48" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((__, rowIndex) => (
              <div
                key={`project-detail-bottom-row-skeleton-${sectionIndex}-${rowIndex}`}
                className="rounded-lg border border-slate-100 px-3 py-2"
              >
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="mt-2 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const DatasetSelectionSkeleton = ({ rowCount = 5 }) => (
  <div className="space-y-2 px-4 py-3" aria-hidden="true">
    {Array.from({ length: rowCount }).map((_, rowIndex) => (
      <div
        key={`dataset-selection-skeleton-${rowIndex}`}
        className="flex items-center justify-between"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-44" />
          <SkeletonBlock className="h-3 w-24" />
        </div>
        <SkeletonBlock className="h-4 w-4 rounded-sm" />
      </div>
    ))}
  </div>
);

export const MemberSelectionSkeleton = ({ rowCount = 2 }) => (
  <div className="space-y-3" aria-hidden="true">
    {Array.from({ length: rowCount }).map((_, rowIndex) => (
      <div
        key={`member-selection-skeleton-${rowIndex}`}
        className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 md:grid-cols-3"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-20" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
        </div>
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-16" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
        </div>
        <div className="flex items-end justify-end">
          <SkeletonBlock className="h-4 w-14" />
        </div>
      </div>
    ))}
  </div>
);

export const DatasetFilesGridSkeleton = ({ itemCount = 10 }) => (
  <div
    className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
    aria-hidden="true"
  >
    {Array.from({ length: itemCount }).map((_, index) => (
      <div
        key={`dataset-file-skeleton-${index}`}
        className="overflow-hidden rounded-lg border border-slate-100"
      >
        <SkeletonBlock className="h-32 w-full rounded-none" />
        <div className="px-2 py-2">
          <SkeletonBlock className="h-3 w-3/4" />
        </div>
      </div>
    ))}
  </div>
);
