import React, { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

const StatCard = ({ title, value, subValue, icon, color = "violet" }) => {
  const colorMap = {
    violet: "from-violet-500 to-violet-600",
    green: "from-emerald-500 to-emerald-600",
    red: "from-rose-500 to-rose-600",
    orange: "from-amber-500 to-amber-600",
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-slate-800">{value}</p>
          {subValue && (
            <p className="text-sm text-slate-500 mt-1">{subValue}</p>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-lg bg-gradient-to-r ${colorMap[color]} flex items-center justify-center`}
        >
          <span className="text-white text-xl">{icon}</span>
        </div>
      </div>
    </div>
  );
};

const PieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-md px-4 py-2 text-sm">
        <p className="font-medium text-slate-800">{payload[0].name}</p>
        <p className="text-slate-600">
          {payload[0].value} task ({payload[0].payload.percent}%)
        </p>
      </div>
    );
  }
  return null;
};

function ReviewerDashboardPage() {
  const [stats, setStats] = useState({
    totalReviewed: 0,
    approved: 0,
    rejected: 0,
    pendingQueue: 0,
  });
  const [resultData, setResultData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);

  useEffect(() => {
    const approved = 142;
    const rejected = 28;
    const total = approved + rejected;

    setStats({
      totalReviewed: total,
      approved,
      rejected,
      pendingQueue: 17,
    });

    setResultData([
      {
        name: "Đã duyệt",
        value: approved,
        percent: Math.round((approved / total) * 100),
      },
      {
        name: "Từ chối",
        value: rejected,
        percent: Math.round((rejected / total) * 100),
      },
    ]);

    setWeeklyData([
      { day: "T2", reviewed: 18 },
      { day: "T3", reviewed: 32 },
      { day: "T4", reviewed: 25 },
      { day: "T5", reviewed: 41 },
      { day: "T6", reviewed: 29 },
      { day: "T7", reviewed: 12 },
      { day: "CN", reviewed: 5 },
    ]);

    setMonthlyData([
      { month: "Th8", approved: 30, rejected: 5 },
      { month: "Th9", approved: 42, rejected: 8 },
      { month: "Th10", approved: 55, rejected: 10 },
      { month: "Th11", approved: 48, rejected: 9 },
      { month: "Th12", approved: 70, rejected: 12 },
      { month: "Th1", approved: 88, rejected: 15 },
      { month: "Th2", approved: 142, rejected: 28 },
    ]);
  }, []);

  const PIE_COLORS = ["#10b981", "#f43f5e"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Dashboard</h1>
        <p className="text-slate-600">Tổng quan hoạt động review của bạn.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng đã review"
          value={stats.totalReviewed}
          icon="🔍"
          color="violet"
        />
        <StatCard
          title="Đã duyệt"
          value={stats.approved}
          subValue={`${Math.round((stats.approved / (stats.totalReviewed || 1)) * 100)}% tổng review`}
          icon="✅"
          color="green"
        />
        <StatCard
          title="Từ chối"
          value={stats.rejected}
          subValue={`${Math.round((stats.rejected / (stats.totalReviewed || 1)) * 100)}% tổng review`}
          icon="❌"
          color="red"
        />
        <StatCard
          title="Chờ review"
          value={stats.pendingQueue}
          subValue="Trong hàng đợi"
          icon="⏳"
          color="orange"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">
            Kết quả review
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Tỉ lệ annotation được duyệt và từ chối
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={resultData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={4}
                dataKey="value"
              >
                {resultData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={PIE_COLORS[index % PIE_COLORS.length]}
                  />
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

        {/* Bar */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">
            Hoạt động trong tuần
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Số annotation đã review trong 7 ngày qua
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={weeklyData}
              margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
            >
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
                formatter={(v) => [`${v} annotation`, "Đã review"]}
              />
              <Bar
                dataKey="reviewed"
                fill="#8b5cf6"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Area chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Lịch sử review theo tháng
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          So sánh số annotation được duyệt và từ chối qua từng tháng
        </p>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart
            data={monthlyData}
            margin={{ top: 4, right: 16, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorRejected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
              </linearGradient>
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
              formatter={(v, name) => [
                `${v} annotation`,
                name === "approved" ? "Đã duyệt" : "Từ chối",
              ]}
            />
            <Legend
              formatter={(value) => (
                <span className="text-sm text-slate-700">
                  {value === "approved" ? "Đã duyệt" : "Từ chối"}
                </span>
              )}
            />
            <Area
              type="monotone"
              dataKey="approved"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#colorApproved)"
              dot={{ r: 4, fill: "#10b981", strokeWidth: 0 }}
            />
            <Area
              type="monotone"
              dataKey="rejected"
              stroke="#f43f5e"
              strokeWidth={2}
              fill="url(#colorRejected)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default ReviewerDashboardPage;
