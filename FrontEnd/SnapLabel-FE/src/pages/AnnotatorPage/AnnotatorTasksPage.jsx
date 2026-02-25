import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const TasksPage = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    search: "",
  });

  // Mock data - thay bằng API call thực tế
  useEffect(() => {
    const mockTasks = [
      {
        id: 1,
        projectName: "Image Classification Project",
        datasetName: "Animals Dataset V2",
        itemsCount: 150,
        completedItems: 112,
        assignedDate: "2026-02-20",
        dueDate: "2026-02-28",
        priority: "high",
        status: "in_progress",
        description: "Phân loại động vật trong các ảnh môi trường tự nhiên",
      },
      {
        id: 2,
        projectName: "Medical Images Analysis",
        datasetName: "X-Ray Scans",
        itemsCount: 200,
        completedItems: 0,
        assignedDate: "2026-02-24",
        dueDate: "2026-03-05",
        priority: "medium",
        status: "pending",
        description: "Xác định bất thường trong ảnh X-quang ngực",
      },
      {
        id: 3,
        projectName: "Document Classification",
        datasetName: "Legal Documents",
        itemsCount: 80,
        completedItems: 80,
        assignedDate: "2026-02-15",
        dueDate: "2026-02-20",
        priority: "low",
        status: "completed",
        description: "Phân loại tài liệu pháp lý theo từng loại",
      },
      {
        id: 4,
        projectName: "Sentiment Analysis",
        datasetName: "Customer Reviews",
        itemsCount: 300,
        completedItems: 45,
        assignedDate: "2026-02-22",
        dueDate: "2026-03-01",
        priority: "high",
        status: "in_progress",
        description: "Phân tích cảm xúc khách hàng qua đánh giá sản phẩm",
      },
      {
        id: 5,
        projectName: "Object Detection",
        datasetName: "Traffic Images",
        itemsCount: 500,
        completedItems: 0,
        assignedDate: "2026-02-25",
        dueDate: "2026-03-10",
        priority: "medium",
        status: "pending",
        description: "Phát hiện và gán nhãn phương tiện giao thông trong ảnh",
      },
    ];
    setTasks(mockTasks);
    setFilteredTasks(mockTasks);
  }, []);

  // Filter tasks based on current filters
  useEffect(() => {
    let filtered = tasks;

    if (filters.status !== "all") {
      filtered = filtered.filter((task) => task.status === filters.status);
    }

    if (filters.priority !== "all") {
      filtered = filtered.filter((task) => task.priority === filters.priority);
    }

    if (filters.search) {
      filtered = filtered.filter(
        (task) =>
          task.projectName
            .toLowerCase()
            .includes(filters.search.toLowerCase()) ||
          task.datasetName
            .toLowerCase()
            .includes(filters.search.toLowerCase()) ||
          task.description.toLowerCase().includes(filters.search.toLowerCase()),
      );
    }

    setFilteredTasks(filtered);
  }, [tasks, filters]);

  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { label: "Chờ xử lý", class: "bg-yellow-100 text-yellow-700" },
      in_progress: { label: "Đang làm", class: "bg-blue-100 text-blue-700" },
      completed: {
        label: "Hoàn thành",
        class: "bg-emerald-100 text-emerald-700",
      },
    };
    const config = statusMap[status];
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${config.class}`}
      >
        {config.label}
      </span>
    );
  };

  const getPriorityBadge = (priority) => {
    const priorityMap = {
      high: {
        label: "Cao",
        class: "bg-rose-100 text-rose-700 border-rose-200",
      },
      medium: {
        label: "Trung bình",
        class: "bg-amber-100 text-amber-700 border-amber-200",
      },
      low: {
        label: "Thấp",
        class: "bg-slate-100 text-slate-700 border-slate-200",
      },
    };
    const config = priorityMap[priority];
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium border ${config.class}`}
      >
        {config.label}
      </span>
    );
  };

  const getProgressPercentage = (task) => {
    return Math.round((task.completedItems / task.itemsCount) * 100);
  };

  const handleStartTask = (task) => {
    navigate(`/annotator/annotation/${task.id}`);
  };

  const getDaysRemaining = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0)
      return { text: `Trễ ${Math.abs(diffDays)} ngày`, class: "text-rose-600" };
    if (diffDays === 0) return { text: "Hôm nay", class: "text-amber-600" };
    if (diffDays === 1) return { text: "Ngày mai", class: "text-amber-600" };
    if (diffDays <= 3)
      return { text: `${diffDays} ngày`, class: "text-amber-600" };
    return { text: `${diffDays} ngày`, class: "text-slate-600" };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">Danh sách task</h1>
            <p className="text-slate-500 text-sm">
              Quản lý và theo dõi tiến độ các task được giao.
            </p>
          </div>
          <div className="flex gap-4 text-center">
            <div className="px-4 py-2 bg-slate-50 rounded-lg">
              <div className="text-2xl font-bold text-slate-800">
                {tasks.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Tổng</div>
            </div>
            <div className="px-4 py-2 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {tasks.filter((t) => t.status === "in_progress").length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Đang làm</div>
            </div>
            <div className="px-4 py-2 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">
                {tasks.filter((t) => t.status === "pending").length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Chờ xử lý</div>
            </div>
            <div className="px-4 py-2 bg-emerald-50 rounded-lg">
              <div className="text-2xl font-bold text-emerald-600">
                {tasks.filter((t) => t.status === "completed").length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Hoàn thành</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Tìm kiếm task..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex gap-4">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="pending">Chờ xử lý</option>
              <option value="in_progress">Đang làm</option>
              <option value="completed">Hoàn thành</option>
            </select>

            <select
              value={filters.priority}
              onChange={(e) => handleFilterChange("priority", e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Tất cả mức độ</option>
              <option value="high">Cao</option>
              <option value="medium">Trung bình</option>
              <option value="low">Thấp</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {filteredTasks.map((task) => {
          const progress = getProgressPercentage(task);
          const daysRemaining = getDaysRemaining(task.dueDate);

          return (
            <div
              key={task.id}
              className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-800">
                      {task.projectName}
                    </h3>
                    {getStatusBadge(task.status)}
                    {getPriorityBadge(task.priority)}
                  </div>

                  <p className="text-slate-600 mb-2">{task.datasetName}</p>
                  <p className="text-sm text-slate-500">{task.description}</p>
                </div>

                <div className="text-right text-sm text-slate-600">
                  <div className="mb-1">
                    Còn lại:{" "}
                    <span className={daysRemaining.class + " font-medium"}>
                      {daysRemaining.text}
                    </span>
                  </div>
                  <div>Hạn: {task.dueDate}</div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <span>📁 {task.itemsCount} items</span>
                  <span>✅ {task.completedItems} hoàn thành</span>
                  <span>📅 Ngày giao: {task.assignedDate}</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">
                    Tiến độ
                  </span>
                  <span className="text-sm text-slate-600">{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      progress === 100 ? "bg-emerald-500" : "bg-blue-500"
                    }`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {task.status === "pending" && (
                  <button
                    onClick={() => handleStartTask(task)}
                    className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
                  >
                    Bắt đầu gán nhãn
                  </button>
                )}

                {task.status === "in_progress" && (
                  <button
                    onClick={() => handleStartTask(task)}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white py-2 px-4 rounded-lg transition-colors font-medium"
                  >
                    Tiếp tục gán nhãn
                  </button>
                )}

                <button className="border border-slate-200 hover:bg-slate-50 text-slate-700 py-2 px-4 rounded-lg transition-colors font-medium">
                  Xem chi tiết
                </button>

                <button className="border border-slate-200 hover:bg-slate-50 text-slate-700 py-2 px-4 rounded-lg transition-colors font-medium">
                  Xem hướng dẫn
                </button>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-lg font-medium text-slate-800 mb-2">
              Không tìm thấy task nào
            </h3>
            <p className="text-slate-600">
              Thử thay đổi bộ lọc để xem thêm task.
            </p>
          </div>
        )}
      </div>

      {/* Summary */}
      {tasks.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">
            Tổng kết
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {tasks.length}
              </div>
              <div className="text-sm text-slate-600">Tổng task</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-600">
                {tasks.filter((t) => t.status === "completed").length}
              </div>
              <div className="text-sm text-slate-600">Hoàn thành</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {tasks.filter((t) => t.status === "in_progress").length}
              </div>
              <div className="text-sm text-slate-600">Đang làm</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-600">
                {tasks.filter((t) => t.status === "pending").length}
              </div>
              <div className="text-sm text-slate-600">Chờ xử lý</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasksPage;
