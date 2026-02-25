import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

/**
 * Shared monthly area chart.
 * Props:
 *   data             — array of { month, [dataKey1], [dataKey2] }
 *   title            — chart title
 *   subtitle         — chart subtitle
 *   areas            — array of area configs:
 *                        { dataKey, stroke, gradientId, gradientColor,
 *                          gradientOpacity, hasDot, label }
 *   tooltipUnit      — unit appended to value in tooltip (e.g. "task", "annotation")
 */
const MonthlyAreaChart = ({ data, title, subtitle, areas, tooltipUnit }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
    <h2 className="text-lg font-semibold text-slate-800 mb-1">{title}</h2>
    <p className="text-sm text-slate-500 mb-4">{subtitle}</p>
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart
        data={data}
        margin={{ top: 4, right: 16, left: -16, bottom: 0 }}
      >
        <defs>
          {areas.map((a) => (
            <linearGradient
              key={a.gradientId}
              id={a.gradientId}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="5%"
                stopColor={a.gradientColor}
                stopOpacity={a.gradientOpacity ?? 0.35}
              />
              <stop offset="95%" stopColor={a.gradientColor} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis
          dataKey="month"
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
          formatter={(v, name) => {
            const area = areas.find((a) => a.dataKey === name);
            return [`${v} ${tooltipUnit}`, area?.label ?? name];
          }}
        />
        <Legend
          formatter={(value) => {
            const area = areas.find((a) => a.dataKey === value);
            return (
              <span className="text-sm text-slate-700">
                {area?.label ?? value}
              </span>
            );
          }}
        />
        {areas.map((a) => (
          <Area
            key={a.dataKey}
            type="monotone"
            dataKey={a.dataKey}
            stroke={a.stroke}
            strokeWidth={2}
            fill={`url(#${a.gradientId})`}
            dot={a.hasDot ? { r: 4, fill: a.stroke, strokeWidth: 0 } : false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

export default MonthlyAreaChart;
