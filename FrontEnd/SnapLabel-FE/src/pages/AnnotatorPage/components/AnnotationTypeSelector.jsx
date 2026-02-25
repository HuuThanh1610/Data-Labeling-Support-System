import React from "react";
import { useNavigate } from "react-router-dom";

const AnnotationTypeSelector = ({ task, onStartTask }) => {
  const navigate = useNavigate();

  const annotationTypes = [
    {
      id: "unified",
      name: "Unified Annotation",
      description: "Choose annotation type within the interface",
      icon: "🖼️",
      route: `/annotator/annotation/${task?.id || 1}`,
      color: "indigo",
    },
    {
      id: "classification",
      name: "Image Classification",
      description: "Assign labels to entire images",
      icon: "🏷️",
      route: "/annotator/annotation",
      color: "blue",
    },
    {
      id: "bounding_box",
      name: "Object Detection",
      description: "Draw bounding boxes around objects",
      icon: "📦",
      route: "/annotator/annotation/bbox",
      color: "emerald",
    },
    {
      id: "semantic_segmentation",
      name: "Semantic Segmentation",
      description: "Pixel-level image segmentation (Coming Soon)",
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
          Choose Annotation Type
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
                      Coming Soon
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-slate-50 rounded-lg">
        <h4 className="font-medium text-slate-800 mb-2">Quick Start Tips:</h4>
        <ul className="text-sm text-slate-600 space-y-1">
          <li>
            • <strong>Unified Annotation:</strong> Choose annotation type
            on-the-fly within the interface
          </li>
          <li>
            • <strong>Classification:</strong> Best for categorizing entire
            images
          </li>
          <li>
            • <strong>Object Detection:</strong> Perfect for identifying and
            locating objects within images
          </li>
          <li>
            • Always check the project guidelines before starting annotation
          </li>
        </ul>
      </div>
    </div>
  );
};

export default AnnotationTypeSelector;
