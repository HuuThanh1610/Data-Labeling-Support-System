import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TasksHeader from "./components/TasksHeader";
import TasksFilter from "./components/TasksFilter";
import TaskCard from "./components/TaskCard";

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

const TasksPage = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    search: "",
  });

  useEffect(() => {
    setTasks(mockTasks);
    setFilteredTasks(mockTasks);
  }, []);

  useEffect(() => {
    let filtered = tasks;
    if (filters.status !== "all")
      filtered = filtered.filter((t) => t.status === filters.status);
    if (filters.priority !== "all")
      filtered = filtered.filter((t) => t.priority === filters.priority);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.projectName.toLowerCase().includes(q) ||
          t.datasetName.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q),
      );
    }
    setFilteredTasks(filtered);
  }, [tasks, filters]);

  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({ ...prev, [filterType]: value }));
  };

  const handleStartTask = (task) => {
    navigate(`/annotator/annotation/${task.id}`);
  };

  return (
    <div className="space-y-6">
      <TasksHeader tasks={tasks} />
      <TasksFilter filters={filters} onFilterChange={handleFilterChange} />
      <div className="space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard key={task.id} task={task} onStart={handleStartTask} />
        ))}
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
    </div>
  );
};

export default TasksPage;
