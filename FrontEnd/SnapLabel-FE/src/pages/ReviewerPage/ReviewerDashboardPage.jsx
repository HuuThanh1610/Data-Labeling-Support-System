import React, { useState, useEffect } from "react";
import StatCard from "../../components/StatCard/StatCard";
import DoughnutChart from "../../components/charts/DoughnutChart";
import WeeklyBarChart from "../../components/charts/WeeklyBarChart";
import MonthlyAreaChart from "../../components/charts/MonthlyAreaChart";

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
    // --- Mock data; replace with real API calls ---
    const approved = 142;
    const rejected = 28;
    const total = approved + rejected;

    setStats({ totalReviewed: total, approved, rejected, pendingQueue: 17 });

    setResultData([
      {
        name: "Approved",
        value: approved,
        percent: Math.round((approved / total) * 100),
      },
      {
        name: "Rejected",
        value: rejected,
        percent: Math.round((rejected / total) * 100),
      },
    ]);

    setWeeklyData([
      { day: "Mon", reviewed: 18 },
      { day: "Tue", reviewed: 32 },
      { day: "Wed", reviewed: 25 },
      { day: "Thu", reviewed: 41 },
      { day: "Fri", reviewed: 29 },
      { day: "Sat", reviewed: 12 },
      { day: "Sun", reviewed: 5 },
    ]);

    setMonthlyData([
      { month: "Aug", approved: 30, rejected: 5 },
      { month: "Sep", approved: 42, rejected: 8 },
      { month: "Oct", approved: 55, rejected: 10 },
      { month: "Nov", approved: 48, rejected: 9 },
      { month: "Dec", approved: 70, rejected: 12 },
      { month: "Jan", approved: 88, rejected: 15 },
      { month: "Feb", approved: 142, rejected: 28 },
    ]);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Dashboard</h1>
        <p className="text-slate-600">Overview of your review activity.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total reviewed"
          value={stats.totalReviewed}
          icon="🔍"
          color="violet"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          subValue={`${Math.round((stats.approved / (stats.totalReviewed || 1)) * 100)}% of total reviews`}
          icon="✅"
          color="green"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          subValue={`${Math.round((stats.rejected / (stats.totalReviewed || 1)) * 100)}% of total reviews`}
          icon="❌"
          color="red"
        />
        <StatCard
          title="Pending review"
          value={stats.pendingQueue}
          subValue="In queue"
          icon="⏳"
          color="orange"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DoughnutChart
          data={resultData}
          title="Review results"
          subtitle="Percentage of approved and rejected annotations"
          colors={["#10b981", "#f43f5e"]}
          paddingAngle={4}
        />
        <WeeklyBarChart
          data={weeklyData}
          subtitle="Number of annotations reviewed in the last 7 days"
          dataKey="reviewed"
          barColor="#8b5cf6"
          tooltipFormatter={(v) => [`${v} annotation`, "Reviewed"]}
        />
      </div>

      {/* Area chart */}
      <MonthlyAreaChart
        data={monthlyData}
        title="Monthly review history"
        subtitle="Compare approved and rejected annotations by month"
        tooltipUnit="annotation"
        areas={[
          {
            dataKey: "approved",
            stroke: "#10b981",
            gradientId: "colorApproved",
            gradientColor: "#10b981",
            gradientOpacity: 0.35,
            hasDot: true,
            label: "Approved",
          },
          {
            dataKey: "rejected",
            stroke: "#f43f5e",
            gradientId: "colorRejected",
            gradientColor: "#f43f5e",
            gradientOpacity: 0.3,
            hasDot: false,
            label: "Rejected",
          },
        ]}
      />
    </div>
  );
}

export default ReviewerDashboardPage;

