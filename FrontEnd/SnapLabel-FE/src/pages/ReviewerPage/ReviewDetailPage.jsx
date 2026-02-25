import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  initTaskReview,
  setItemDecision,
  setItemComment,
  setTaskCurrentIndex,
  clearTaskReview,
  selectTaskItems,
  selectTaskDecisions,
  selectTaskCurrentIndex,
} from "../../feature/reviewer/reviewerSlice";

const mockItems = [
  {
    id: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Cat03.jpg/1200px-Cat03.jpg",
    annotationType: "classification",
    selectedLabels: ["Mèo", "Động vật"],
    boundingBoxes: [],
  },
  {
    id: 2,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/YellowLabradorLooking_new.jpg/1200px-YellowLabradorLooking_new.jpg",
    annotationType: "classification",
    selectedLabels: ["Chó"],
    boundingBoxes: [],
  },
  {
    id: 3,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Cute_dog.jpg/1200px-Cute_dog.jpg",
    annotationType: "bounding_box",
    selectedLabels: [],
    boundingBoxes: [
      { id: "b1", label: "Chó", x: 80, y: 60, width: 200, height: 180 },
      { id: "b2", label: "Chó", x: 300, y: 100, width: 150, height: 130 },
    ],
  },
  {
    id: 4,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Collage_of_Nine_Dogs.jpg/1200px-Collage_of_Nine_Dogs.jpg",
    annotationType: "classification",
    selectedLabels: ["Chó", "Nhiều đối tượng"],
    boundingBoxes: [],
  },
];

const BOX_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

function BBoxOverlay({ boxes, imgSize }) {
  if (!boxes.length || !imgSize.width) return null;
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={imgSize.width}
      height={imgSize.height}
      viewBox={`0 0 ${imgSize.naturalWidth || imgSize.width} ${imgSize.naturalHeight || imgSize.height}`}
      preserveAspectRatio="none"
    >
      {boxes.map((box, i) => (
        <g key={box.id}>
          <rect
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
            fill="none"
            stroke={BOX_COLORS[i % BOX_COLORS.length]}
            strokeWidth="2"
          />
          <rect
            x={box.x}
            y={box.y - 18}
            width={box.label.length * 7 + 10}
            height={18}
            fill={BOX_COLORS[i % BOX_COLORS.length]}
            rx={3}
          />
          <text
            x={box.x + 5}
            y={box.y - 5}
            fill="white"
            fontSize={11}
            fontFamily="sans-serif"
          >
            {box.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ReviewDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state — persist qua navigation
  const items = useSelector(selectTaskItems(taskId));
  const decisions = useSelector(selectTaskDecisions(taskId));
  const currentIndex = useSelector(selectTaskCurrentIndex(taskId));

  // Local state chỉ cho textarea + img size + submitted
  const [comment, setComment] = useState("");
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [submitted, setSubmitted] = useState(false);
  const [submitSummary, setSubmitSummary] = useState({ approved: 0, rejected: 0 });

  // Khởi tạo Redux nếu chưa có dữ liệu cho task này
  useEffect(() => {
    dispatch(initTaskReview({ taskId, items: mockItems }));
  }, [taskId, dispatch]);

  const currentItem = items[currentIndex];

  // Sync comment từ Redux khi chuyển ảnh
  useEffect(() => {
    if (currentItem && decisions[currentItem.id] !== undefined) {
      setComment(decisions[currentItem.id]?.comment || "");
    }
  }, [currentIndex, currentItem?.id]); // eslint-disable-line

  const handleDecision = (decision) => {
    if (!currentItem) return;
    dispatch(setItemDecision({ taskId, itemId: currentItem.id, decision }));
  };

  const handleCommentChange = (val) => {
    setComment(val);
    if (currentItem) {
      dispatch(setItemComment({ taskId, itemId: currentItem.id, comment: val }));
    }
  };

  const handleNavigate = (newIndex) => {
    dispatch(setTaskCurrentIndex({ taskId, index: newIndex }));
  };

  const handleSubmitAll = () => {
    console.log("Submit review for task", taskId, decisions);
    // Capture counts BEFORE clearing Redux to show correct numbers on submitted screen
    const vals = Object.values(decisions);
    const approved = vals.filter((d) => d.decision === "approve").length;
    const rejected = vals.filter((d) => d.decision === "reject").length;
    setSubmitSummary({ approved, rejected });
    dispatch(clearTaskReview({ taskId }));
    setSubmitted(true);
    setTimeout(() => navigate("/reviewer/queue"), 1500);
  };

  const decisionValues = Object.values(decisions);
  const reviewedCount = decisionValues.filter((d) => d.decision !== null).length;
  const approvedCount = decisionValues.filter((d) => d.decision === "approve").length;
  const rejectedCount = decisionValues.filter((d) => d.decision === "reject").length;
  const allReviewed = items.length > 0 && reviewedCount === items.length;

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-100 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">
            Đã gửi kết quả review!
          </h2>
          <p className="text-slate-500 text-sm">
            Duyệt {submitSummary.approved} &bull; Từ chối {submitSummary.rejected}
          </p>
          <p className="text-slate-400 text-xs mt-2">
            Đang chuyển về hàng đợi...
          </p>
        </div>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-400">Đang tải dữ liệu...</p>
      </div>
    );
  }

  const currentDecision = decisions[currentItem.id];

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Review Task #{taskId}
          </h1>
          <p className="text-sm text-slate-500">
            Ảnh {currentIndex + 1}/{items.length} &bull;{" "}
            <span className="text-emerald-600">{approvedCount} duyệt</span>{" "}
            &bull;{" "}
            <span className="text-rose-600">{rejectedCount} từ chối</span>{" "}
            &bull;{" "}
            <span className="text-amber-600">
              {items.length - reviewedCount} chưa review
            </span>
          </p>
        </div>

        {/* Progress bar */}
        <div className="flex-1 min-w-40 max-w-xs">
          <div className="flex gap-0.5 h-2 rounded-full overflow-hidden bg-slate-100">
            {items.map((item) => {
              const d = decisions[item.id]?.decision;
              return (
                <div
                  key={item.id}
                  className={`flex-1 transition-all ${
                    d === "approve"
                      ? "bg-emerald-500"
                      : d === "reject"
                        ? "bg-rose-500"
                        : "bg-slate-200"
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-1 text-right">
            {reviewedCount}/{items.length} đã review
          </p>
        </div>

        <button
          onClick={() => navigate("/reviewer/queue")}
          className="text-sm text-slate-500 hover:text-slate-700 font-medium"
        >
          ← Quay lại
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Image panel */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">
              Item #{currentItem.id}
            </span>
            <span
              className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                currentItem.annotationType === "classification"
                  ? "bg-violet-100 text-violet-700"
                  : "bg-sky-100 text-sky-700"
              }`}
            >
              {currentItem.annotationType === "classification"
                ? "Phân loại ảnh"
                : "Phát hiện đối tượng"}
            </span>
          </div>
          <div
            className="relative w-full bg-slate-50 flex items-center justify-center"
            style={{ minHeight: 360 }}
          >
            <img
              src={currentItem.imageUrl}
              alt={`Item ${currentItem.id}`}
              className="max-w-full max-h-[500px] object-contain"
              onLoad={(e) => {
                setImgSize({
                  width: e.target.offsetWidth,
                  height: e.target.offsetHeight,
                  naturalWidth: e.target.naturalWidth,
                  naturalHeight: e.target.naturalHeight,
                });
              }}
            />
            {currentItem.annotationType === "bounding_box" && (
              <BBoxOverlay
                boxes={currentItem.boundingBoxes}
                imgSize={imgSize}
              />
            )}
          </div>
        </div>

        {/* Review panel */}
        <div className="flex flex-col gap-4">
          {/* Annotation info */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Nhãn của annotator
            </h3>
            {currentItem.annotationType === "classification" && (
              <div className="flex flex-wrap gap-2">
                {currentItem.selectedLabels.length > 0 ? (
                  currentItem.selectedLabels.map((label) => (
                    <span
                      key={label}
                      className="px-3 py-1 bg-violet-100 text-violet-700 rounded-full text-sm font-medium"
                    >
                      {label}
                    </span>
                  ))
                ) : (
                  <p className="text-slate-400 text-sm">Chưa gán nhãn</p>
                )}
              </div>
            )}
            {currentItem.annotationType === "bounding_box" && (
              <div className="space-y-2">
                {currentItem.boundingBoxes.length > 0 ? (
                  currentItem.boundingBoxes.map((box, i) => (
                    <div
                      key={box.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: BOX_COLORS[i % BOX_COLORS.length],
                        }}
                      />
                      <span className="text-slate-700 font-medium">
                        {box.label}
                      </span>
                      <span className="text-slate-400 text-xs ml-auto">
                        {box.width}×{box.height}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-sm">
                    Không có bounding box
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Decision */}
          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Quyết định
            </h3>
            <div className="flex gap-3 mb-4">
              <button
                onClick={() => handleDecision("approve")}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
                  currentDecision?.decision === "approve"
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                }`}
              >
                ✅ Duyệt
              </button>
              <button
                onClick={() => handleDecision("reject")}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all border-2 ${
                  currentDecision?.decision === "reject"
                    ? "bg-rose-500 border-rose-500 text-white"
                    : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
                }`}
              >
                ❌ Từ chối
              </button>
            </div>

            <textarea
              value={comment}
              onChange={(e) => handleCommentChange(e.target.value)}
              placeholder="Nhận xét (tùy chọn)..."
              rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
            />
          </div>

          {/* Navigation */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => handleNavigate(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Trước
              </button>
              <button
                onClick={() =>
                  handleNavigate(Math.min(items.length - 1, currentIndex + 1))
                }
                disabled={currentIndex === items.length - 1}
                className="flex-1 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Tiếp →
              </button>
            </div>

            {/* Item thumbnails */}
            <div className="flex gap-1 flex-wrap">
              {items.map((item, idx) => {
                const d = decisions[item.id]?.decision;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(idx)}
                    className={`w-8 h-8 rounded text-xs font-bold transition-all border-2 ${
                      idx === currentIndex
                        ? "border-violet-500 bg-violet-50 text-violet-700"
                        : d === "approve"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                          : d === "reject"
                            ? "border-rose-300 bg-rose-50 text-rose-600"
                            : "border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmitAll}
            disabled={!allReviewed}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
              allReviewed
                ? "bg-violet-600 hover:bg-violet-700 text-white shadow-md"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            {allReviewed
              ? `Nộp kết quả (${approvedCount} duyệt / ${rejectedCount} từ chối)`
              : `Còn ${items.length - reviewedCount} ảnh chưa review`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;
