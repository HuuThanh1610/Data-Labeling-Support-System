import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearErrorTypeError,
  createErrorTypeRequest,
  deleteErrorTypeRequest,
  fetchErrorTypesRequest,
  updateErrorTypeRequest,
} from "../../../feature/errorType/errorTypeSlice";

const DEFAULT_FORM = {
  name: "",
  severity: "MAJOR",
};

const SEVERITY_OPTIONS = ["CRITICAL", "MAJOR", "MINOR"];

const severityPillClass = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-100",
  MAJOR: "bg-amber-50 text-amber-700 border-amber-100",
  MINOR: "bg-emerald-50 text-emerald-700 border-emerald-100",
};

function ErrorTypeControllerPage() {
  const dispatch = useDispatch();
  const { items, loading, mutating, error } = useSelector(
    (state) => state.errorType,
  );

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    dispatch(fetchErrorTypesRequest());
  }, [dispatch]);

  useEffect(() => () => {
    dispatch(clearErrorTypeError());
  }, [dispatch]);

  const filteredItems = useMemo(() => {
    const keyword = String(search || "").trim().toLowerCase();
    return (items || []).filter((item) => {
      const matchesSearch =
        !keyword ||
        String(item?.name || "")
          .toLowerCase()
          .includes(keyword);
      const matchesSeverity =
        severityFilter === "ALL" ||
        String(item?.severity || "").toUpperCase() === severityFilter;
      return matchesSearch && matchesSeverity;
    });
  }, [items, search, severityFilter]);

  const resetForm = () => {
    setFormData(DEFAULT_FORM);
    setEditingId(null);
    setFormError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError("");

    const name = String(formData?.name || "").trim();
    const severity = String(formData?.severity || "").toUpperCase();

    if (!name) {
      setFormError("Error type name is required.");
      return;
    }
    if (!SEVERITY_OPTIONS.includes(severity)) {
      setFormError("Severity must be CRITICAL, MAJOR, or MINOR.");
      return;
    }

    const payload = { name, severity };

    if (editingId) {
      dispatch(
        updateErrorTypeRequest({
          id: editingId,
          payload,
          onSuccess: () => {
            resetForm();
          },
        }),
      );
      return;
    }

    dispatch(
      createErrorTypeRequest({
        payload,
        onSuccess: () => {
          resetForm();
        },
      }),
    );
  };

  const handleEdit = (item) => {
    setEditingId(item?.id || null);
    setFormData({
      name: item?.name || "",
      severity: item?.severity || "MAJOR",
    });
    setFormError("");
  };

  const handleDelete = (item) => {
    const id = Number(item?.id);
    if (!Number.isFinite(id) || id <= 0) return;

    const confirmed = window.confirm(
      `Delete error type "${item?.name || "Unknown"}"?`,
    );
    if (!confirmed) return;

    dispatch(deleteErrorTypeRequest({ id }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Error Type Management
          </h1>
          <p className="text-sm text-slate-500">
            Create and maintain review error types used across the system.
          </p>
        </div>
      </div>

      {(error || formError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {formError || error}
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-100 shadow-md p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">
            {editingId ? "Edit Error Type" : "Create Error Type"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300"
            >
              Cancel edit
            </button>
          )}
        </div>

        <form
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_auto]"
          onSubmit={handleSubmit}
        >
          <input
            value={formData.name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="Error type name"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            maxLength={120}
            disabled={mutating}
          />
          <select
            value={formData.severity}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, severity: e.target.value }))
            }
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            disabled={mutating}
          >
            {SEVERITY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={mutating}
            className="rounded-xl px-4 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {mutating
              ? "Saving..."
              : editingId
                ? "Update error type"
                : "Create error type"}
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by error type name..."
          className="w-full sm:w-80 rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="w-full sm:w-48 rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          <option value="ALL">All severities</option>
          {SEVERITY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 shadow-md overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Error type list</h2>
          {(loading || mutating) && (
            <span className="text-xs text-indigo-600">Loading...</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Severity</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-500">{item.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        severityPillClass[item.severity] ||
                        "bg-slate-50 text-slate-700 border-slate-100"
                      }`}
                    >
                      {item.severity || "N/A"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(item)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-700 transition"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filteredItems.length && (
            <div className="px-6 py-8 text-center text-slate-500 text-sm">
              No error types found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ErrorTypeControllerPage;

