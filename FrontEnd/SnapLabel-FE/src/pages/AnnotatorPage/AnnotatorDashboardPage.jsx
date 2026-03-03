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
        name: "Completed",
        value: completed,
        percent: Math.round((completed / total) * 100),
      },
      {
        name: "In progress",
        value: inProgress,
        percent: Math.round((inProgress / total) * 100),
      },
      {
        name: "Pending",
        value: pending,
        percent: Math.round((pending / total) * 100),
      },
    ]);

    setWeeklyData([
      { day: "Mon", images: 45 },
      { day: "Tue", images: 72 },
      { day: "Wed", images: 38 },
      { day: "Thu", images: 95 },
      { day: "Fri", images: 61 },
      { day: "Sat", images: 23 },
      { day: "Sun", images: 10 },
    ]);

    setMonthlyData([
      { month: "Aug", completed: 5, total: 8 },
      { month: "Sep", completed: 8, total: 12 },
      { month: "Oct", completed: 11, total: 15 },
      { month: "Nov", completed: 9, total: 14 },
      { month: "Dec", completed: 14, total: 18 },
      { month: "Jan", completed: 16, total: 20 },
      { month: "Feb", completed: 18, total: 28 },
    ]);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Dashboard</h1>
        <p className="text-slate-600">
          Welcome back! Here is an overview of your workload.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total tasks"
          value={stats.totalTasks}
          icon="📋"
          color="blue"
        />
        <StatCard
          title="Completed"
          value={stats.completedTasks}
          subValue={`${Math.round((stats.completedTasks / (stats.totalTasks || 1)) * 100)}% of total tasks`}
          icon="✅"
          color="green"
        />
        <StatCard
          title="Labeled images"
          value={stats.totalAnnotated.toLocaleString()}
          subValue="Total"
          icon="🖼️"
          color="orange"
        />
        <StatCard
          title="Accuracy rate"
          value={`${stats.accuracyRate}%`}
          subValue="Medium"
          icon="🎯"
          color="purple"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DoughnutChart
          data={taskStatusData}
          title="Task status distribution"
          subtitle="Current percentage by task status"
          colors={["#10b981", "#3b82f6", "#f59e0b"]}
          paddingAngle={3}
        />
        <WeeklyBarChart
          data={weeklyData}
          subtitle="Labeled images in the last 7 days"
          dataKey="images"
          barColor="#3b82f6"
          tooltipFormatter={(v) => [`${v} images`, "Labeled"]}
        />
      </div>

      {/* Charts Row 2 */}
      <MonthlyAreaChart
        data={monthlyData}
        title="Monthly completion progress"
        subtitle="Compare assigned and completed tasks by month"
        tooltipUnit="task"
        areas={[
          {
            dataKey: "total",
            stroke: "#94a3b8",
            gradientId: "colorTotal",
            gradientColor: "#94a3b8",
            gradientOpacity: 0.3,
            hasDot: false,
            label: "Assigned",
          },
          {
            dataKey: "completed",
            stroke: "#10b981",
            gradientId: "colorCompleted",
            gradientColor: "#10b981",
            gradientOpacity: 0.35,
            hasDot: true,
            label: "Completed",
          },
        ]}
      />
    </div>
  );
}

export default AnnotatorDashboardPage;

