import React, { useCallback, useEffect, useRef } from "react";
import Quill from "quill";
import "quill/dist/quill.snow.css";

const Step4Guideline = ({ guidelines, setGuidelines }) => {
  const guidelinesRef = useRef(guidelines);
  const editorHostsRef = useRef([]);

  useEffect(() => {
    guidelinesRef.current = guidelines;
  }, [guidelines]);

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

  const updateGuideline = useCallback((index, patch) => {
    setGuidelines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }, [setGuidelines]);

  const initEditors = useCallback((items) => {
    editorHostsRef.current = editorHostsRef.current.slice(0, items.length);

    items.forEach((g, idx) => {
      const host = editorHostsRef.current[idx];
      if (!host) return;

      host.innerHTML = "";
      const editorElement = document.createElement("div");
      host.appendChild(editorElement);

      const quill = new Quill(editorElement, {
        theme: "snow",
        placeholder: "Nhap guideline...",
        modules: {
          toolbar: [
            [{ header: [1, 2, 3, false] }],
            ["bold", "italic", "underline"],
            [{ list: "ordered" }, { list: "bullet" }],
            [{ align: [] }],
            ["link", "clean"],
          ],
        },
      });

      if (g.contentMarkdown) {
        quill.clipboard.dangerouslyPasteHTML(g.contentMarkdown);
      }

      quill.on("text-change", () => {
        const html = quill.root.innerHTML;
        updateGuideline(idx, {
          contentMarkdown: html === "<p><br></p>" ? "" : html,
        });
      });
    });
  }, [updateGuideline]);

  useEffect(() => {
    initEditors(guidelinesRef.current);
  }, [initEditors]);

  useEffect(() => {
    initEditors(guidelinesRef.current);
  }, [guidelines.length, initEditors]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-800">Guidelines</h4>
        <button
          onClick={addGuideline}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          + Them guideline
        </button>
      </div>

      {guidelines.map((g, idx) => (
        <div
          key={idx}
          className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600">
              Tieu de <span className="text-rose-500">*</span>
            </label>
            <input
              value={g.title}
              onChange={(e) => updateGuideline(idx, { title: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-600">Noi dung guideline</label>
            <div
              ref={(el) => {
                editorHostsRef.current[idx] = el;
              }}
              className="rounded-lg border border-slate-200 bg-white"
            />
            <p className="text-[11px] text-slate-500">
              Co the copy/paste tu Word, editor se giu format co ban nhu bold, list, heading, table.
            </p>
          </div>

          <div className="flex items-center justify-end">
            {guidelines.length > 1 && (
              <button
                onClick={() => removeGuideline(idx)}
                className="text-xs text-rose-600 hover:underline"
              >
                Xoa
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default Step4Guideline;
