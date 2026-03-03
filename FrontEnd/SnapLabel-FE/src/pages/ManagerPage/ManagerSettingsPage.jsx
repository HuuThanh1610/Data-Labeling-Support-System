import React from "react";

function ManagerSettingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Settings
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            SLA & Alerts
          </h1>
          <p className="text-sm text-slate-600">
            Set thresholds for progress vs deadline, max reject rate, and alert channels.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
            Save settings
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
            Send test alert
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">SLA Rules</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="text-sm text-slate-600">
                Alert when progress &lt; (%)
              </label>
              <input
                type="number"
                defaultValue={70}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600">
                Deadline below (days)
              </label>
              <input
                type="number"
                defaultValue={2}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600">
                Maximum reject rate (%)
              </label>
              <input
                type="number"
                defaultValue={10}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Alert channels</h2>
          <div className="mt-4 space-y-3">
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" defaultChecked className="h-4 w-4" />
              Email
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" defaultChecked className="h-4 w-4" />
              Slack / Teams webhook
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4" />
              SMS
            </label>
            <div>
              <label className="text-sm text-slate-600">Webhook URL</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="https://hooks.slack.com/..."
              />
            </div>
            <div>
              <label className="text-sm text-slate-600">
                Alert recipient email
              </label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="ops@company.com"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Alert banner</h2>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            Batch Risk-Doc-OCR: progress 41%, deadline 1 days. A red badge is shown
            on the Projects tab.
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            SLA nearing: 3 batch below 2 days, progress &lt; 70%.
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerSettingsPage;


