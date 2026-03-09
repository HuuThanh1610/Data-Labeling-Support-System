import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/**
 * Shared weekly bar chart.
 * Props:
 *   data             — array of { day, [dataKey] }
 *   subtitle         — string shown under the title
 *   dataKey          — bar data key (e.g. "images", "reviewed")
 *   barColor         — hex color for the bars (default blue)
 *   tooltipFormatter — (value) => [label, name] for recharts Tooltip formatter
 */
const WeeklyBarChart = ({
  data,
  title = "Weekly Activity",
  subtitle,
  dataKey,
  barColor = "#3b82f6",
  tooltipFormatter,
}) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <h2 className="text-lg font-semibold text-slate-800 mb-1">{title}</h2>
    <p className="text-sm text-slate-500 mb-4">{subtitle}</p>
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 13, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
            fontSize: "13px",
          }}
          formatter={tooltipFormatter}
        />
        <Bar
          dataKey={dataKey}
          fill={barColor}
          radius={[6, 6, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default WeeklyBarChart;
