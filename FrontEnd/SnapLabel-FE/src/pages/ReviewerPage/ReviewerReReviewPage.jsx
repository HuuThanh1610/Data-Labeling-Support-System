import React, { useEffect, useMemo, useState } from "react";

const MOCK_RE_REVIEW_TASKS = [
  {
    id: "rr-001",
    projectName: "Traffic Objects",
    annotatorName: "Data Annotator",
    approvedCount: 1,
    rejectedCount: 3,
    resubmittedItems: 2,
    lastUpdate: "2026-03-14",
    note: "Objects were relabeled and waiting for second pass.",
  },
  {
    id: "rr-002",
    projectName: "Retail Shelf",
    annotatorName: "Annotator Team B",
    approvedCount: 4,
    rejectedCount: 5,
    resubmittedItems: 5,
    lastUpdate: "2026-03-13",
    note: "Classification labels were updated after feedback.",
  },
];
const SKELETON_TASK_COUNT = 3;

function ReReviewTaskCardSkeleton() {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 animate-pulse">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-5 w-24 rounded-full bg-slate-200" />
          </div>
          <div className="h-4 w-72 rounded bg-slate-200" />
          <div className="h-4 w-full max-w-md rounded bg-slate-200" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-slate-200" />
          <div className="h-4 w-28 rounded bg-slate-200" />
          <div className="h-4 w-28 rounded bg-slate-200" />
        </div>
      </div>
      <div className="h-10 w-44 rounded-lg bg-slate-200 mt-4" />
    </div>
  );
}

function ReviewerReReviewPage() {
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  const query = search.trim().toLowerCase();
  const filteredTasks = useMemo(() => {
    if (!query) return MOCK_RE_REVIEW_TASKS;
    return MOCK_RE_REVIEW_TASKS.filter(
      (task) =>
        task.projectName.toLowerCase().includes(query) ||
        task.annotatorName.toLowerCase().includes(query),
    );
  }, [query]);
  const reReviewStats = useMemo(
    () => ({
      total: filteredTasks.length,
      pending: filteredTasks.reduce(
        (sum, task) => sum + Number(task.resubmittedItems || 0),
        0,
      ),
      approved: filteredTasks.reduce(
        (sum, task) => sum + Number(task.approvedCount || 0),
        0,
      ),
      rejected: filteredTasks.reduce(
        (sum, task) => sum + Number(task.rejectedCount || 0),
        0,
      ),
    }),
    [filteredTasks],
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between gap-4 flex-col lg:flex-row">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">
              Re-review Queue
            </h1>
            <p className="text-slate-500 text-sm">
              Tasks that need a second review after annotator updates.
            </p>
          </div>
          <div className="flex gap-2 text-center flex-wrap lg:justify-end">
            <div className="px-3 py-2 bg-slate-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-slate-800">
                {loading ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  reReviewStats.total
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Tasks</div>
            </div>
            <div className="px-3 py-2 bg-amber-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-amber-700">
                {loading ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  reReviewStats.pending
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Pending</div>
            </div>
            <div className="px-3 py-2 bg-emerald-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-emerald-700">
                {loading ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  reReviewStats.approved
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Approved</div>
            </div>
            <div className="px-3 py-2 bg-rose-50 rounded-lg min-w-24">
              <div className="text-lg font-bold text-rose-700">
                {loading ? (
                  <div className="h-7 w-8 mx-auto rounded bg-slate-200 animate-pulse" />
                ) : (
                  reReviewStats.rejected
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Rejected</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
        <input
          type="text"
          placeholder="Search by project or annotator..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
        />
      </div>

      <div className="space-y-3">
        {loading && (
          Array.from({ length: SKELETON_TASK_COUNT }).map((_, index) => (
            <ReReviewTaskCardSkeleton key={`rereview-skeleton-${index}`} />
          ))
        )}

        {!loading && filteredTasks.map((task) => (
          <div
            key={task.id}
            className="bg-white rounded-xl p-5 shadow-sm border border-slate-100"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-slate-800">
                    {task.projectName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                    Needs re-review
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Annotator: {task.annotatorName} | Last update:{" "}
                  {task.lastUpdate}
                </p>
                <p className="text-sm text-slate-600 mt-2">{task.note}</p>
              </div>

              <div className="text-right text-sm">
                <p className="text-emerald-600 font-semibold">
                  {task.approvedCount || 0} approved
                </p>
                <p className="text-rose-600 font-semibold">
                  {task.rejectedCount} rejected
                </p>
                <p className="text-amber-600 font-semibold">
                  {task.resubmittedItems} resubmitted
                </p>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled
                className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-400 cursor-not-allowed"
              >
                Open review (coming soon)
              </button>
            </div>
          </div>
        ))}

        {!loading && filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-100 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No re-review tasks found
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              Re-review tasks from API will appear here once integration is
              ready.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReviewerReReviewPage;
