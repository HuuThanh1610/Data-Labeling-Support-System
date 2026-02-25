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
        <DoughnutChart
          data={resultData}
          title="Kết quả review"
          subtitle="Tỉ lệ annotation được duyệt và từ chối"
          colors={["#10b981", "#f43f5e"]}
          paddingAngle={4}
        />
        <WeeklyBarChart
          data={weeklyData}
          subtitle="Số annotation đã review trong 7 ngày qua"
          dataKey="reviewed"
          barColor="#8b5cf6"
          tooltipFormatter={(v) => [`${v} annotation`, "Đã review"]}
        />
      </div>

      {/* Area chart */}
      <MonthlyAreaChart
        data={monthlyData}
        title="Lịch sử review theo tháng"
        subtitle="So sánh số annotation được duyệt và từ chối qua từng tháng"
        tooltipUnit="annotation"
        areas={[
          {
            dataKey: "approved",
            stroke: "#10b981",
            gradientId: "colorApproved",
            gradientColor: "#10b981",
            gradientOpacity: 0.35,
            hasDot: true,
            label: "Đã duyệt",
          },
          {
            dataKey: "rejected",
            stroke: "#f43f5e",
            gradientId: "colorRejected",
            gradientColor: "#f43f5e",
            gradientOpacity: 0.3,
            hasDot: false,
            label: "Từ chối",
          },
        ]}
      />
    </div>
  );
}

export default ReviewerDashboardPage;
