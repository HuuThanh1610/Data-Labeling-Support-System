import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const GuidelinesPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const projects = useSelector((state) => state.project.projects);

  const project = projectId
    ? projects.find((p) => String(p.id) === String(projectId))
    : null;

  const displayItems = (project?.guidelines || []).map((g) => ({
    id: g.id,
    title: g.title,
    content: g.contentMarkdown,
    attachmentUrl: g.attachmentUrl,
  }));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-1">
          {project && (
            <button
              onClick={() => navigate(-1)}
              className="text-slate-400 hover:text-slate-600 text-sm"
            >
              ← Back
            </button>
          )}
          <h1 className="text-2xl font-bold text-slate-800">
            {project ? `Guidelines: ${project.name}` : "Guidelines"}
          </h1>
        </div>
        <p className="text-slate-500 text-sm">
          Please read the guidelines carefully before starting to annotation.
        </p>
      </div>

      {displayItems.length === 0 && (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
          <p className="text-slate-500">This project has no guidelines yet.</p>
        </div>
      )}

      {displayItems.map((g) => (
        <div
          key={g.id}
          className="bg-white rounded-xl shadow-sm border border-slate-100"
        >
          <div className="p-6 border-b border-slate-100 flex items-start justify-between">
            <h2 className="text-lg font-semibold text-slate-800">{g.title}</h2>
          </div>
          <div className="p-6">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
              {g.content}
            </pre>
            {g.attachmentUrl && (
              <a
                href={g.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-sm text-blue-600 hover:underline"
              >
                📎 View Attachment
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default GuidelinesPage;
