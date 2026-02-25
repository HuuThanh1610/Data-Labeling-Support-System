import React from "react";
import { useNavigate } from "react-router-dom";

const AnnotationTypeSelector = ({ task, onStartTask }) => {
  const navigate = useNavigate();

  const annotationTypes = [
    {
      id: "unified",
      name: "Gán nhãn tổng hợp",
      description: "Chọn kiểu gán nhãn trong giao diện",
      icon: "🖼️",
      route: `/annotator/annotation/${task?.id || 1}`,
      color: "indigo",
    },
    {
      id: "classification",
      name: "Phân loại ảnh",
      description: "Gán nhãn cho toàn bộ ảnh",
      icon: "🏷️",
      route: "/annotator/annotation",
      color: "blue",
    },
    {
      id: "bounding_box",
      name: "Phát hiện đối tượng",
      description: "Vẽ khung bao quanh đối tượng trong ảnh",
      icon: "📦",
      route: "/annotator/annotation/bbox",
      color: "emerald",
    },
    {
      id: "semantic_segmentation",
      name: "Phân vùng ngữ nghĩa",
      description: "Phân vùng ảnh theo từng pixel (Sắp ra mắt)",
      icon: "🎨",
      route: "#",
      color: "purple",
      disabled: true,
    },
  ];

  const handleTypeSelect = (type) => {
    if (type.disabled) return;

    if (onStartTask) {
      onStartTask(task, type.id);
    }
    navigate(type.route);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-2">
          Chọn kiểu gán nhãn
        </h3>
        {task && (
          <p className="text-sm text-slate-600">
            Task: {task.projectName} - {task.datasetName}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {annotationTypes.map((type) => {
          const colorMap = {
            indigo:
              "border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50",
            blue: "border-blue-200 hover:border-blue-300 hover:bg-blue-50",
            emerald:
              "border-emerald-200 hover:border-emerald-300 hover:bg-emerald-50",
            purple:
              "border-purple-200 hover:border-purple-300 hover:bg-purple-50",
          };

          return (
            <button
              key={type.id}
              onClick={() => handleTypeSelect(type)}
              disabled={type.disabled}
              className={`p-4 border-2 rounded-xl text-left transition-all duration-200 ${
                type.disabled
                  ? "opacity-50 cursor-not-allowed border-slate-200"
                  : `cursor-pointer ${colorMap[type.color]}`
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="text-2xl">{type.icon}</div>
                <div className="flex-1">
                  <h4 className="font-semibold text-slate-800 mb-1">
                    {type.name}
                  </h4>
                  <p className="text-sm text-slate-600">{type.description}</p>
                  {type.disabled && (
                    <span className="inline-block mt-2 px-2 py-1 bg-slate-100 text-slate-500 text-xs rounded-full">
                      Sắp ra mắt
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-slate-50 rounded-lg">
        <h4 className="font-medium text-slate-800 mb-2">Mẹo bắt đầu nhanh:</h4>
        <ul className="text-sm text-slate-600 space-y-1">
          <li>
            • <strong>Gán nhãn tổng hợp:</strong> Chọn kiểu gán nhãn linh hoạt ngay trong giao diện
          </li>
          <li>
            • <strong>Phân loại ảnh:</strong> Phù hợp khi cần phân loại toàn bộ ảnh
          </li>
          <li>
            • <strong>Phát hiện đối tượng:</strong> Dùng khi cần xác định vị trí đối tượng trong ảnh
          </li>
          <li>
            • Luôn đọc hướng dẫn dự án trước khi bắt đầu gán nhãn
          </li>
        </ul>
      </div>
    </div>
  );
};

export default AnnotationTypeSelector;
