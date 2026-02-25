import React, { useState, useEffect } from "react";
import StatCard from "../../components/StatCard/StatCard";
import DoughnutChart from "../../components/charts/DoughnutChart";
import WeeklyBarChart from "../../components/charts/WeeklyBarChart";
import MonthlyAreaChart from "../../components/charts/MonthlyAreaChart";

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

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DoughnutChart
          data={taskStatusData}
          title="Phân bố trạng thái task"
          subtitle="Tỉ lệ các task theo trạng thái hiện tại"
          colors={["#10b981", "#3b82f6", "#f59e0b"]}
          paddingAngle={3}
        />
        <WeeklyBarChart
          data={weeklyData}
          subtitle="Số ảnh đã gán nhãn trong 7 ngày qua"
          dataKey="images"
          barColor="#3b82f6"
          tooltipFormatter={(v) => [`${v} ảnh`, "Gán nhãn"]}
        />
      </div>

      {/* Charts Row 2 */}
      <MonthlyAreaChart
        data={monthlyData}
        title="Tiến độ hoàn thành theo tháng"
        subtitle="So sánh số task được giao và số task đã hoàn thành qua từng tháng"
        tooltipUnit="task"
        areas={[
          {
            dataKey: "total",
            stroke: "#94a3b8",
            gradientId: "colorTotal",
            gradientColor: "#94a3b8",
            gradientOpacity: 0.3,
            hasDot: false,
            label: "Được giao",
          },
          {
            dataKey: "completed",
            stroke: "#10b981",
            gradientId: "colorCompleted",
            gradientColor: "#10b981",
            gradientOpacity: 0.35,
            hasDot: true,
            label: "Hoàn thành",
          },
        ]}
      />
    </div>
  );
}

export default AnnotatorDashboardPage;
