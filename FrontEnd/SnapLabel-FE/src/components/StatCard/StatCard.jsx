import React from "react";

const colorMap = {
  blue: "from-blue-500 to-blue-600",
  green: "from-emerald-500 to-emerald-600",
  orange: "from-amber-500 to-amber-600",
  purple: "from-purple-500 to-purple-600",
  violet: "from-violet-500 to-violet-600",
  red: "from-rose-500 to-rose-600",
  sky: "from-sky-500 to-sky-600",
  pink: "from-pink-500 to-pink-600",
};

const StatCard = ({ title, value, subValue, icon, color = "blue" }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-600 mb-1">{title}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        {subValue && <p className="text-sm text-slate-500 mt-1">{subValue}</p>}
      </div>
      <div
        className={`w-12 h-12 rounded-lg bg-linear-to-r ${colorMap[color]} flex items-center justify-center`}
      >
        <span className="text-white text-xl">{icon}</span>
      </div>
    </div>
  </div>
);

export default StatCard;
