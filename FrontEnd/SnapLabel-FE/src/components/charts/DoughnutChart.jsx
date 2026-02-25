import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const PieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-md px-4 py-2 text-sm">
        <p className="font-medium text-slate-800">{payload[0].name}</p>
        <p className="text-slate-600">
          {payload[0].value} ({payload[0].payload.percent}%)
        </p>
      </div>
    );
  }
  return null;
};

/**
 * Shared donut / pie chart.
 * Props:
 *   data         — array of { name, value, percent }
 *   title        — chart title
 *   subtitle     — chart subtitle
 *   colors       — array of hex color strings
 *   paddingAngle — gap between slices (default 3)
 */
const DoughnutChart = ({ data, title, subtitle, colors, paddingAngle = 3 }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <h2 className="text-lg font-semibold text-slate-800 mb-1">{title}</h2>
    <p className="text-sm text-slate-500 mb-4">{subtitle}</p>
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={65}
          outerRadius={100}
          paddingAngle={paddingAngle}
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Pie>
        <Tooltip content={<PieTooltip />} />
        <Legend
          formatter={(value) => (
            <span className="text-sm text-slate-700">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  </div>
);

export default DoughnutChart;
