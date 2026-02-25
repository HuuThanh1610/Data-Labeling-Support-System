import React, { useState, useEffect } from "react";
import QueueHeader from "./components/QueueHeader";
import QueueStats from "./components/QueueStats";
import QueueSearch from "./components/QueueSearch";
import QueueTaskCard from "./components/QueueTaskCard";

const mockTasks = [
  {
    id: 1,
    projectName: "Animal Classification Project",
    datasetName: "Animals Dataset V2",
    annotatorName: "Nguyen Van A",
    submittedAt: "2026-02-24",
    itemsCount: 150,
    annotationType: "classification",
    status: "pending",
    approvedCount: 0,
    rejectedCount: 0,
  },
  {
    id: 2,
    projectName: "Medical Images Analysis",
    datasetName: "X-Ray Scans",
    annotatorName: "Tran Thi B",
    submittedAt: "2026-02-23",
    itemsCount: 80,
    annotationType: "bounding_box",
    status: "in_review",
    approvedCount: 40,
    rejectedCount: 5,
  },
  {
    id: 3,
    projectName: "Document Classification",
    datasetName: "Legal Documents",
    annotatorName: "Le Van C",
    submittedAt: "2026-02-22",
    itemsCount: 60,
    annotationType: "classification",
    status: "done",
    approvedCount: 55,
    rejectedCount: 5,
  },
  {
    id: 4,
    projectName: "Vehicle Detection",
    datasetName: "Street Cameras",
    annotatorName: "Pham Thi D",
    submittedAt: "2026-02-25",
    itemsCount: 200,
    annotationType: "bounding_box",
    status: "pending",
    approvedCount: 0,
    rejectedCount: 0,
  },
  {
    id: 5,
    projectName: "Food Recognition",
    datasetName: "Vietnamese Dishes",
    annotatorName: "Hoang Van E",
    submittedAt: "2026-02-21",
    itemsCount: 120,
    annotationType: "classification",
    status: "done",
    approvedCount: 110,
    rejectedCount: 10,
  },
];

function ReviewerQueuePage() {
  const [tasks, setTasks] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setTasks(mockTasks);
  }, []);

  const filtered = tasks.filter((t) => {
    const matchStatus = filterStatus === "all" || t.status === filterStatus;
    const matchSearch =
      t.projectName.toLowerCase().includes(search.toLowerCase()) ||
      t.annotatorName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    in_review: tasks.filter((t) => t.status === "in_review").length,
    done: tasks.filter((t) => t.status === "done").length,
  };

  return (
    <div className="space-y-6">
      <QueueHeader />
      <QueueStats
        counts={counts}
        filterStatus={filterStatus}
        onFilterChange={setFilterStatus}
      />
      <QueueSearch search={search} onSearch={setSearch} />

      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-100">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-slate-500">Không tìm thấy task nào.</p>
          </div>
        )}
        {filtered.map((task) => (
          <QueueTaskCard key={task.id} task={task} />
        ))}
      </div>
    </div>
  );
}

export default ReviewerQueuePage;
