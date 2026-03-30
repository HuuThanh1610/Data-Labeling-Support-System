import React from "react";

export const SkeletonBlock = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-md bg-slate-200/80 ${className}`.trim()}
  />
);

export const ManagerDashboardLoadingSkeleton = () => (
  <div className="space-y-6" aria-hidden="true">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="h-9 w-60 max-w-full" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>
      <SkeletonBlock className="h-10 w-28 rounded-xl" />
    </div>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, cardIndex) => (
        <div
          key={`manager-dashboard-summary-skeleton-${cardIndex}`}
          className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
        >
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="mt-3 h-8 w-20" />
          <SkeletonBlock className="mt-2 h-3 w-40" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {Array.from({ length: 2 }).map((_, chartIndex) => (
        <div
          key={`manager-dashboard-chart-skeleton-${chartIndex}`}
          className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm"
        >
          <SkeletonBlock className="h-6 w-52" />
          <SkeletonBlock className="mt-2 h-4 w-64 max-w-full" />
          <SkeletonBlock className="mt-6 h-72 w-full rounded-xl" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((__, legendIndex) => (
              <SkeletonBlock
                key={`manager-dashboard-chart-legend-skeleton-${chartIndex}-${legendIndex}`}
                className="h-4 w-32"
              />
            ))}
          </div>
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {Array.from({ length: 2 }).map((_, cardIndex) => (
        <div
          key={`manager-dashboard-mid-card-skeleton-${cardIndex}`}
          className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm"
        >
          <SkeletonBlock className="h-6 w-44" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((__, rowIndex) => (
              <SkeletonBlock
                key={`manager-dashboard-mid-row-skeleton-${cardIndex}-${rowIndex}`}
                className="h-10 w-full rounded-lg"
              />
            ))}
          </div>
        </div>
      ))}
    </div>

    <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <SkeletonBlock className="h-6 w-40" />
        <SkeletonBlock className="h-4 w-20" />
      </div>
      <div className="space-y-3 px-4 py-4">
        {Array.from({ length: 5 }).map((_, rowIndex) => (
          <div
            key={`manager-dashboard-table-skeleton-${rowIndex}`}
            className="grid grid-cols-1 gap-3 rounded-lg border border-slate-100 p-3 md:grid-cols-7"
          >
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-4 w-14" />
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-7 w-16 rounded-lg" />
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
      <SkeletonBlock className="h-6 w-52" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 4 }).map((_, rowIndex) => (
          <div
            key={`manager-dashboard-queue-skeleton-${rowIndex}`}
            className="grid grid-cols-2 gap-3 rounded-lg border border-slate-100 p-3 md:grid-cols-4"
          >
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const DatasetTableLoadingRows = ({ rowCount = 6 }) => {
  const columnWidths = ["w-10", "w-48", "w-24", "w-40"];

  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <tr
          key={`dataset-table-skeleton-${rowIndex}`}
          className="border-b border-slate-100 last:border-b-0"
        >
          {columnWidths.map((width, colIndex) => (
            <td
              key={`dataset-table-skeleton-cell-${rowIndex}-${colIndex}`}
              className="px-4 py-3"
            >
              <SkeletonBlock className={`h-4 ${width}`} />
            </td>
          ))}
          <td className="px-4 py-3">
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-7 w-12 rounded-lg" />
              <SkeletonBlock className="h-7 w-12 rounded-lg" />
              <SkeletonBlock className="h-7 w-14 rounded-lg" />
              <SkeletonBlock className="h-7 w-14 rounded-lg" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
};

export const DatasetFilesLoadingSkeleton = ({ itemCount = 12 }) => (
  <div
    className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
    aria-hidden="true"
  >
    {Array.from({ length: itemCount }).map((_, index) => (
      <div
        key={`dataset-files-skeleton-${index}`}
        className="overflow-hidden rounded-lg border border-slate-100"
      >
        <SkeletonBlock className="h-32 w-full rounded-none" />
        <div className="space-y-2 px-2 py-2">
          <SkeletonBlock className="h-3 w-4/5" />
          <SkeletonBlock className="h-7 w-full rounded-md" />
        </div>
      </div>
    ))}
  </div>
);
