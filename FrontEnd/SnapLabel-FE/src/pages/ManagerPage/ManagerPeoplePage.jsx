import React from "react";

const people = [
  {
    name: "My",
    role: "Reviewer",
    skills: ["CV", "BBox", "QA"],
    velocity: 120,
    quality: 96,
    availability: "Online",
  },
  {
    name: "Hùng",
    role: "Annotator",
    skills: ["NLP", "Intent", "VN"],
    velocity: 95,
    quality: 91,
    availability: "Idle",
  },
  {
    name: "Linh",
    role: "Reviewer",
    skills: ["Audio", "Sentiment"],
    velocity: 80,
    quality: 94,
    availability: "Online",
  },
  {
    name: "Hà",
    role: "Annotator",
    skills: ["OCR", "Doc"],
    velocity: 70,
    quality: 88,
    availability: "Offline",
  },
];

const availabilityMap = {
  Online: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Offline: "bg-slate-100 text-slate-600 border-slate-200",
  Idle: "bg-sky-50 text-sky-700 border-sky-200",
};

const ProgressBar = ({ value, color }) => {
  const colors = {
    emerald: "from-emerald-500 to-emerald-600",
    sky: "from-sky-500 to-sky-600",
  };
  return (
    <div className="h-2 w-full rounded-full bg-slate-100">
      <div
        className={`h-2 rounded-full bg-gradient-to-r ${
          colors[color] || colors.emerald
        }`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
};

function ManagerPeoplePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            People
          </p>
          <h1 className="text-3xl font-semibold text-slate-900">
            Quản lý nhân sự gán nhãn / reviewer
          </h1>
          <p className="text-sm text-slate-600">
            Thông tin kỹ năng, velocity, chất lượng và bulk actions.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700">
            Bulk assign
          </button>
          <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
            Capacity planning
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Bảng nhân sự
          </h2>
          <div className="flex gap-2 text-xs font-semibold text-slate-600">
            <button className="rounded-lg border border-slate-200 px-3 py-1 hover:border-sky-200 hover:text-sky-700">
              Assign vào batch
            </button>
            <button className="rounded-lg border border-slate-200 px-3 py-1 hover:border-amber-200 hover:text-amber-700">
              Tạm dừng nhận task
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Tên</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Kỹ năng</th>
                <th className="px-4 py-3 text-left">Velocity (task/day)</th>
                <th className="px-4 py-3 text-left">Quality</th>
                <th className="px-4 py-3 text-left">Availability</th>
                <th className="px-4 py-3 text-left">Bulk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p) => (
                <tr key={p.name} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.role}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {p.velocity}
                      </span>
                      <div className="w-24">
                        <ProgressBar value={Math.min(p.velocity, 120)} color="sky" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {p.quality}%
                      </span>
                      <div className="w-24">
                        <ProgressBar value={p.quality} color="emerald" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        availabilityMap[p.availability] || "bg-slate-50 text-slate-700"
                      }`}
                    >
                      {p.availability}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700">
                      Assign
                    </button>
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-amber-200 hover:text-amber-700">
                      Pause
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ManagerPeoplePage;
