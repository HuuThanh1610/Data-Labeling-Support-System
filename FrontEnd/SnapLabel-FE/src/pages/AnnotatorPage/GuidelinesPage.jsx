import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  clearProjectGuidelines,
  fetchProjectGuidelinesRequest,
} from "../../feature/project/projectSlice";

function GuidelinesPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const projectGuidelines = useSelector((state) => state.project.projectGuidelines);

  const isCurrentProject =
    projectId && String(projectGuidelines.projectId) === String(projectId);
  const guidelines = isCurrentProject ? projectGuidelines.items || [] : [];
  const loading = projectGuidelines.loading && isCurrentProject;
  const error = isCurrentProject ? projectGuidelines.error : null;

  const projectName =
    location.state?.projectName || `Project #${projectId || "N/A"}`;

  useEffect(() => {
    if (!projectId) return;
    dispatch(fetchProjectGuidelinesRequest({ projectId }));
    return () => {
      dispatch(clearProjectGuidelines());
    };
  }, [dispatch, projectId]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Guidelines</h1>
            <p className="text-slate-500 text-sm mt-1">{projectName}</p>
          </div>
          <button
            onClick={() => navigate("/annotator/tasks")}
            className="px-3 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            Back to tasks
          </button>
        </div>
      </div>

      {loading && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <p className="text-slate-500 text-sm">Loading guidelines...</p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <p className="text-rose-500 text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && guidelines.length === 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <p className="text-slate-500 text-sm">
            No guidelines found for this project.
          </p>
        </div>
      )}

      {!loading &&
        !error &&
        guidelines.map((guideline) => (
          <div
            key={guideline.id}
            className="bg-white rounded-xl shadow-sm border border-slate-100"
          >
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800">
                {guideline.title || "Untitled guideline"}
              </h2>
            </div>
            <div className="p-6">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
                {guideline.contentMarkdown || guideline.content || ""}
              </pre>
              {guideline.attachmentUrl && (
                <a
                  href={guideline.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 text-sm text-blue-600 hover:underline"
                >
                  View attachment
                </a>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}

export default GuidelinesPage;
