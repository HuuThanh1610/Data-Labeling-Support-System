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
            SLA & cảnh báo
          </h1>
          <p className="text-sm text-slate-600">
            Đặt ngưỡng tiến độ vs deadline, tỉ lệ reject tối đa, kênh cảnh báo.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            Lưu cấu hình
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            Gửi test alert
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Rule SLA</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="text-sm text-slate-600">
                Cảnh báo khi tiến độ &lt; (%)
              </label>
              <input
                type="number"
                defaultValue={70}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600">
                Deadline còn dưới (ngày)
              </label>
              <input
                type="number"
                defaultValue={2}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-slate-600">
                Tỉ lệ reject tối đa (%)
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
          <h2 className="text-lg font-semibold text-slate-900">Kênh cảnh báo</h2>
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
                Email nhận cảnh báo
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
        <h2 className="text-lg font-semibold text-slate-900">Banner cảnh báo</h2>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            Batch Risk-Doc-OCR: tiến độ 41%, deadline 1 ngày. Badge đỏ hiển thị
            ở tab Projects.
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            SLA nearing: 3 batch còn dưới 2 ngày, tiến độ &lt; 70%.
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerSettingsPage;
