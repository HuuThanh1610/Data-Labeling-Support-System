import React from "react";

const Step4Guideline = ({ guidelines, setGuidelines }) => {
  const addGuideline = () => {
    setGuidelines((prev) => [
      ...prev,
      {
        title: "",
        contentMarkdown: "",
        attachmentUrl: "",
      },
    ]);
  };

  const removeGuideline = (index) => {
    setGuidelines((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">Guidelines</h4>
        <button
          onClick={addGuideline}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          + Thêm guideline
        </button>
      </div>
      {guidelines.map((g, idx) => (
        <div
          key={idx}
          className="grid gap-3 md:grid-cols-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600">
              Tiêu đề <span className="text-rose-500">*</span>
            </label>
            <input
              value={g.title}
              onChange={(e) =>
                setGuidelines((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, title: e.target.value } : item,
                  ),
                )
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-xs text-slate-600">
              Nội dung (markdown)
            </label>
            <textarea
              value={g.contentMarkdown}
              onChange={(e) =>
                setGuidelines((prev) =>
                  prev.map((item, i) =>
                    i === idx
                      ? { ...item, contentMarkdown: e.target.value }
                      : item,
                  ),
                )
              }
              rows={2}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end">
            {guidelines.length > 1 && (
              <button
                onClick={() => removeGuideline(idx)}
                className="text-xs text-rose-600 hover:underline"
              >
                Xóa
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default Step4Guideline;
