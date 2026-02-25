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

// ---------- Stat Card ----------
const StatCard = ({ title, value, subValue, icon, color = "blue" }) => {
  const colorMap = {
    blue: "from-blue-500 to-blue-600",
    green: "from-emerald-500 to-emerald-600",
    orange: "from-amber-500 to-amber-600",
    purple: "from-purple-500 to-purple-600",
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

// ---------- Custom Tooltip for Pie ----------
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

// ---------- Main ----------
function AnnotatorDashboardPage() {
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    totalAnnotated: 0,
    accuracyRate: 0,
  });

  const [taskStatusData, setTaskStatusData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);

  useEffect(() => {
    // --- Mock data; replace with real API calls ---
    const completed = 18;
    const inProgress = 4;
    const pending = 6;
    const total = completed + inProgress + pending;

    setStats({
      totalTasks: total,
      completedTasks: completed,
      pendingTasks: pending,
      inProgressTasks: inProgress,
      totalAnnotated: 1340,
      accuracyRate: 94,
    });

    setTaskStatusData([
      {
        name: "Hoàn thành",
        value: completed,
        percent: Math.round((completed / total) * 100),
      },
      {
        name: "Đang làm",
        value: inProgress,
        percent: Math.round((inProgress / total) * 100),
      },
      {
        name: "Chờ xử lý",
        value: pending,
        percent: Math.round((pending / total) * 100),
      },
    ]);

    setWeeklyData([
      { day: "T2", images: 45 },
      { day: "T3", images: 72 },
      { day: "T4", images: 38 },
      { day: "T5", images: 95 },
      { day: "T6", images: 61 },
      { day: "T7", images: 23 },
      { day: "CN", images: 10 },
    ]);

    setMonthlyData([
      { month: "Th8", completed: 5, total: 8 },
      { month: "Th9", completed: 8, total: 12 },
      { month: "Th10", completed: 11, total: 15 },
      { month: "Th11", completed: 9, total: 14 },
      { month: "Th12", completed: 14, total: 18 },
      { month: "Th1", completed: 16, total: 20 },
      { month: "Th2", completed: 18, total: 28 },
    ]);
  }, []);

  const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Dashboard</h1>
        <p className="text-slate-600">
          Chào mừng trở lại! Đây là tổng quan công việc của bạn.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng số task"
          value={stats.totalTasks}
          icon="📋"
          color="blue"
        />
        <StatCard
          title="Đã hoàn thành"
          value={stats.completedTasks}
          subValue={`${Math.round((stats.completedTasks / (stats.totalTasks || 1)) * 100)}% tổng task`}
          icon="✅"
          color="green"
        />
        <StatCard
          title="Ảnh đã gán nhãn"
          value={stats.totalAnnotated.toLocaleString()}
          subValue="Tổng cộng"
          icon="🖼️"
          color="orange"
        />
        <StatCard
          title="Tỉ lệ chính xác"
          value={`${stats.accuracyRate}%`}
          subValue="Trung bình"
          icon="🎯"
          color="purple"
        />
      </div>

      {/* Charts Row 1: Pie + Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">
            Phân bố trạng thái task
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Tỉ lệ các task theo trạng thái hiện tại
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={taskStatusData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
              >
                {taskStatusData.map((entry, index) => (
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

        {/* Bar chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">
            Hoạt động trong tuần
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Số ảnh đã gán nhãn trong 7 ngày qua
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
                formatter={(v) => [`${v} ảnh`, "Gán nhãn"]}
              />
              <Bar
                dataKey="images"
                fill="#3b82f6"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2: Area */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Tiến độ hoàn thành theo tháng
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          So sánh số task được giao và số task đã hoàn thành qua từng tháng
        </p>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart
            data={monthlyData}
            margin={{ top: 4, right: 16, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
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
                `${v} task`,
                name === "total" ? "Được giao" : "Hoàn thành",
              ]}
            />
            <Legend
              formatter={(value) => (
                <span className="text-sm text-slate-700">
                  {value === "total" ? "Được giao" : "Hoàn thành"}
                </span>
              )}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#94a3b8"
              strokeWidth={2}
              fill="url(#colorTotal)"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="completed"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#colorCompleted)"
              dot={{ r: 4, fill: "#10b981", strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default AnnotatorDashboardPage;
