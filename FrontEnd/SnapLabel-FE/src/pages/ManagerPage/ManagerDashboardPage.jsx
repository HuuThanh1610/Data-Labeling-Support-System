import React, { useMemo } from "react";

const TrendTag = ({ value }) => {
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        positive
          ? "bg-indigo-50 text-indigo-700"
          : "bg-rose-50 text-rose-700"
      }`}
    >
      {positive ? "+" : "−"}
      {Math.abs(value)}%
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const map = {
    "Running": "bg-amber-50 text-amber-700 border-amber-200",
    "In review": "bg-sky-50 text-sky-700 border-sky-200",
    "Completed": "bg-indigo-50 text-indigo-700 border-indigo-200",
    "At risk of delay": "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        map[status] || "bg-slate-50 text-slate-700 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
};

const colorMap = {
  indigo: "from-indigo-500 to-indigo-600",
  sky: "from-sky-500 to-sky-600",
  amber: "from-amber-500 to-amber-600",
};

const ProgressBar = ({ value, color = "indigo" }) => (
  <div className="h-2 w-full rounded-full bg-slate-100">
    <div
      className={`h-2 rounded-full bg-linear-to-r ${
        colorMap[color] || colorMap.indigo
      }`}
      style={{ width: `${value}%` }}
    />
  </div>
);

const buildConicStops = (segments) => {
  let acc = 0;
  return segments
    .map((seg) => {
      const start = acc;
      acc += seg.value;
      return `${seg.color} ${start * 3.6}deg ${acc * 3.6}deg`;
    })
    .join(", ");
};

function ManagerDashboardPage() {
  const summary = [
    { label: "Batches pending review", value: 12, trend: 8 },
    { label: "Weekly progress", value: "76%", trend: 5 },
    { label: "Return rate", value: "6.2%", trend: -1.1 },
    { label: "SLA nearing deadline", value: 3, trend: 2 },
  ];

  const projects = [
    {
      name: "Retail-Image-2026Q1",
      domain: "Computer Vision",
      progress: 78,
      eta: "2 days",
      status: "Running",
    },
    {
      name: "Chat-Intent-VN",
      domain: "NLP",
      progress: 55,
      eta: "4 days",
      status: "In review",
    },
    {
      name: "Callcenter-QA",
      domain: "Audio",
      progress: 92,
      eta: "On track",
      status: "Completed",
    },
    {
      name: "Risk-Doc-OCR",
      domain: "OCR",
      progress: 41,
      eta: "1 day",
      status: "At risk of delay",
    },
  ];

  const reviewQueue = [
    {
      id: "#8841",
      project: "Retail-Image-2026Q1",
      priority: "High",
      items: 42,
      assignee: "Linh",
      due: "Today",
    },
    {
      id: "#8834",
      project: "Chat-Intent-VN",
      priority: "Medium",
      items: 30,
      assignee: "Đạt",
      due: "Tomorrow",
    },
    {
      id: "#8826",
      project: "Risk-Doc-OCR",
      priority: "High",
      items: 18,
      assignee: "Hà",
      due: "Urgent",
    },
    {
      id: "#8819",
      project: "Callcenter-QA",
      priority: "Low",
      items: 60,
      assignee: "Tuấn",
      due: "3 days",
    },
  ];

  const people = [
    { name: "My", role: "Reviewer", load: 78, quality: 96 },
    { name: "Hùng", role: "Annotator", load: 64, quality: 91 },
    { name: "Linh", role: "Reviewer", load: 52, quality: 94 },
    { name: "Hà", role: "Annotator", load: 35, quality: 88 },
  ];

  const riskProjects = useMemo(
    () => projects.filter((p) => p.status === "At risk of delay"),
    [projects],
  );

  const productionTrend = [120, 150, 180, 210, 190, 230, 260];
  const taskStack = [
    { label: "New", value: 20, color: "bg-blue-500" },
    { label: "In-Progress", value: 35, color: "bg-amber-500" },
    { label: "Done", value: 70, color: "bg-indigo-500" },
    { label: "Returned", value: 15, color: "bg-rose-500" },
  ];
  const stackTotal = taskStack.reduce((sum, i) => sum + i.value, 0) || 1;
  const errorDonut = [
    { label: "Missing data", value: 35, color: "#f97316" },
    { label: "Incorrect labels", value: 45, color: "#ef4444" },
    { label: "Missed deadline", value: 20, color: "#0ea5e9" },
  ];
  const actionItems = [
    { name: "Risk-Doc-OCR", reason: "Deadline 1 days, progress 41%" },
    { name: "Retail-Image-2026Q1", reason: "Returned 3 times/week" },
    { name: "Chat-Intent-VN", reason: "Reviewer missing review slots" },
    { name: "Callcenter-QA", reason: "Accuracy below 93%" },
    { name: "OCR-Bill-Latam", reason: "New batch reviewer not assigned yet" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Manager workspace
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            Project & Quality Coordination
          </h1>
          <p className="text-sm text-slate-600">
            Overview of progress, review queue, and team capacity.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
            Create new batch
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
            Export report
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <div className="mt-2 flex items-end justify-between">
              <span className="text-2xl font-semibold text-slate-900">
                {item.value}
              </span>
              <TrendTag value={item.trend} />
            </div>
            <div className="mt-3 h-1 rounded-full bg-linear-to-r from-indigo-100 via-sky-100 to-slate-100" />
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Labeling throughput (7 days)
              </h3>
              <p className="text-sm text-slate-500">Line/Area trend</p>
            </div>
            <span className="text-xs font-semibold text-slate-600">Sample</span>
          </div>
          <div className="mt-4 h-44 rounded-xl bg-linear-to-b from-indigo-50 to-white border border-indigo-100 p-4">
            <div className="flex h-full items-end gap-2">
              {productionTrend.map((v, idx) => (
                <div key={idx} className="flex-1">
                  <div
                    className="w-full rounded-t-lg bg-indigo-500/70"
                    style={{ height: `${(v / 260) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-500">
              <span>T-6</span>
              <span>T-5</span>
              <span>T-4</span>
              <span>T-3</span>
              <span>T-2</span>
              <span>T-1</span>
              <span>Today</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Status distribution
          </h3>
          <p className="text-sm text-slate-500">Stacked bar</p>
          <div className="mt-4 space-y-3">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="flex h-full">
                {taskStack.map((s) => (
                  <div
                    key={s.label}
                    className={s.color}
                    style={{ width: `${(s.value / stackTotal) * 100}%` }}
                    title={s.label}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
              {taskStack.map((s) => (
                <span
                  key={s.label}
                  className="flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1"
                >
                  <span className={`h-2 w-2 rounded-full ${s.color}`} />
                  {s.label} ({Math.round((s.value / stackTotal) * 100)}%)
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-semibold text-slate-900">
              Error rate by type
            </h4>
            <p className="text-xs text-slate-500 mb-2">Donut chart</p>
            <div className="flex items-center gap-4">
              <div
                className="h-28 w-28 rounded-full"
                style={{
                  background: `conic-gradient(${buildConicStops(errorDonut)})`,
                }}
              />
              <div className="space-y-2 text-xs font-semibold text-slate-600">
                {errorDonut.map((e) => (
                  <div key={e.label} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: e.color }}
                    />
                    <span>
                      {e.label}: {e.value}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action items */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Needs action
            </h2>
            <p className="text-sm text-slate-500">
              Top 5 batches close to deadline or frequently returned.
            </p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {actionItems.map((a) => (
            <div
              key={a.name}
              className="flex items-center justify-between px-6 py-3 hover:bg-slate-50/70"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{a.name}</p>
                <p className="text-xs text-slate-500">{a.reason}</p>
              </div>
              <div className="flex gap-2 text-xs font-semibold">
                <button className="rounded-lg border border-rose-200 px-3 py-1 text-rose-700 hover:bg-rose-50">
                  View details
                </button>
                <button className="rounded-lg border border-slate-200 px-3 py-1 text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                  Reassign
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Projects */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Active projects
            </h2>
            <p className="text-sm text-slate-500">
              Track progress and ETA of each batch
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {projects.length} projects
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Domain</th>
                <th className="px-4 py-3 text-left">Progress</th>
                <th className="px-4 py-3 text-left">ETA</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => (
                <tr key={p.name} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.domain}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {p.progress}%
                      </span>
                      <div className="w-32">
                        <ProgressBar value={p.progress} />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.eta}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review queue + People load */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Review queue
              </h3>
              <p className="text-sm text-slate-500">
                Prioritize items close to deadline
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              {reviewQueue.length} batch
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {reviewQueue.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.project}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.id} · {item.items} item · assigned to {item.assignee}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.priority === "High"
                        ? "bg-rose-50 text-rose-700"
                        : item.priority === "Low"
                        ? "bg-slate-100 text-slate-600"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    Priority {item.priority}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Due: {item.due}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Team capacity
              </h3>
              <p className="text-sm text-slate-500">
                Reviewer/annotator distribution by workload
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              {people.length} people
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {people.map((person) => (
              <div
                key={person.name}
                className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {person.name}
                  </p>
                  <p className="text-xs text-slate-500">{person.role}</p>
                </div>
                <div className="w-48 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Load</span>
                    <span className="font-semibold text-slate-900">
                      {person.load}%
                    </span>
                  </div>
                  <ProgressBar value={person.load} color="sky" />
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Quality</span>
                    <span className="font-semibold text-slate-900">
                      {person.quality}%
                    </span>
                  </div>
                  <ProgressBar value={person.quality} color="indigo" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Risk & Alerts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              SLA alerts
            </h3>
            <span className="text-xs font-semibold text-rose-600">
              {riskProjects.length} at risk
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {riskProjects.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/60 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-rose-800">
                    {p.name}
                  </p>
                  <p className="text-xs text-rose-700">
                    ETA: {p.eta} · Progress {p.progress}%
                  </p>
                </div>
                <button className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-white">
                  Reassign
                </button>
              </div>
            ))}
            {!riskProjects.length && (
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                No batches are currently at risk of delay.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Recent activity
          </h3>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <div className="flex gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-indigo-500" />
              <div>
                <p className="font-semibold">Linh approved 30 item</p>
                <p className="text-xs text-slate-500">10 minutes ago</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-sky-500" />
              <div>
                <p className="font-semibold">Batch Chat-Intent-VN reviewed</p>
                <p className="text-xs text-slate-500">30 minutes ago</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-amber-500" />
              <div>
                <p className="font-semibold">Risk-Doc-OCR was flagged as at risk</p>
                <p className="text-xs text-slate-500">1 hours ago</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-slate-400" />
              <div>
                <p className="font-semibold">Weekly report export completed</p>
                <p className="text-xs text-slate-500">Yesterday</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerDashboardPage;


