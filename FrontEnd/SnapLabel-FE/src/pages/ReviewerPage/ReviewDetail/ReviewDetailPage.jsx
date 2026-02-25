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
} from "../../../feature/reviewer/reviewerSlice";
import ReviewImagePanel from "./components/ReviewImagePanel/ReviewImagePanel";
import AnnotationInfoPanel from "./components/AnnotationInfoPanel";
import DecisionPanel from "./components/DecisionPanel";
import ReviewNavigation from "./components/ReviewNavigation";

const REJECT_REASONS = [
  "Nhãn không chính xác",
  "Bounding box sai vị trí hoặc kích thước",
  "Thiếu nhãn quan trọng",
  "Hình ảnh bị mờ / chất lượng kém",
  "Annotation bị trùng lặp",
  "Không đúng hướng dẫn gán nhãn",
  "Khác",
];

const BOX_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

// TODO: thay bằng API call thực tế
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

function ReviewDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state — persist qua navigation
  const items = useSelector(selectTaskItems(taskId));
  const decisions = useSelector(selectTaskDecisions(taskId));
  const currentIndex = useSelector(selectTaskCurrentIndex(taskId));

  // Local state
  const [comment, setComment] = useState("");
  const [selectedReason, setSelectedReason] = useState("");
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [submitted, setSubmitted] = useState(false);
  const [submitSummary, setSubmitSummary] = useState({
    approved: 0,
    rejected: 0,
  });

  // Khởi tạo Redux nếu chưa có dữ liệu cho task này
  useEffect(() => {
    dispatch(initTaskReview({ taskId, items: mockItems }));
  }, [taskId, dispatch]);

  const currentItem = items[currentIndex];

  // Sync lý do / comment từ Redux khi chuyển ảnh
  useEffect(() => {
    if (currentItem && decisions[currentItem.id] !== undefined) {
      const saved = decisions[currentItem.id]?.comment || "";
      if (saved === "") {
        setSelectedReason("");
        setComment("");
      } else if (REJECT_REASONS.slice(0, -1).includes(saved)) {
        setSelectedReason(saved);
        setComment("");
      } else {
        setSelectedReason("Khác");
        setComment(saved);
      }
    }
  }, [currentIndex, currentItem?.id]); // eslint-disable-line

  // --- Handlers ---
  const handleDecision = (decision) => {
    if (!currentItem) return;
    dispatch(setItemDecision({ taskId, itemId: currentItem.id, decision }));
  };

  const handleReasonSelect = (reason) => {
    setSelectedReason(reason);
    setComment("");
    if (currentItem) {
      dispatch(
        setItemComment({
          taskId,
          itemId: currentItem.id,
          comment: reason !== "Khác" ? reason : "",
        }),
      );
    }
  };

  const handleCommentChange = (val) => {
    setComment(val);
    if (currentItem) {
      dispatch(
        setItemComment({ taskId, itemId: currentItem.id, comment: val }),
      );
    }
  };

  const handleNavigate = (newIndex) => {
    dispatch(setTaskCurrentIndex({ taskId, index: newIndex }));
  };

  const handleSubmitAll = () => {
    const vals = Object.values(decisions);
    const approved = vals.filter((d) => d.decision === "approve").length;
    const rejected = vals.filter((d) => d.decision === "reject").length;
    setSubmitSummary({ approved, rejected });
    dispatch(clearTaskReview({ taskId }));
    setSubmitted(true);
    setTimeout(() => navigate("/reviewer/queue"), 1500);
  };

  // --- Derived values ---
  const decisionValues = Object.values(decisions);
  const reviewedCount = decisionValues.filter(
    (d) => d.decision !== null,
  ).length;
  const approvedCount = decisionValues.filter(
    (d) => d.decision === "approve",
  ).length;
  const rejectedCount = decisionValues.filter(
    (d) => d.decision === "reject",
  ).length;
  const allReviewed = items.length > 0 && reviewedCount === items.length;

  // --- Screens ---
  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-100 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">
            Đã gửi kết quả review!
          </h2>
          <p className="text-slate-500 text-sm">
            Duyệt {submitSummary.approved} &bull; Từ chối{" "}
            {submitSummary.rejected}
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

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ReviewImagePanel
          item={currentItem}
          imgSize={imgSize}
          onImgLoad={setImgSize}
          boxColors={BOX_COLORS}
        />

        <div className="flex flex-col gap-4">
          <AnnotationInfoPanel item={currentItem} boxColors={BOX_COLORS} />

          <DecisionPanel
            currentDecision={currentDecision}
            selectedReason={selectedReason}
            comment={comment}
            rejectReasons={REJECT_REASONS}
            onDecision={handleDecision}
            onReasonSelect={handleReasonSelect}
            onCommentChange={handleCommentChange}
          />

          <ReviewNavigation
            items={items}
            decisions={decisions}
            currentIndex={currentIndex}
            allReviewed={allReviewed}
            approvedCount={approvedCount}
            rejectedCount={rejectedCount}
            onNavigate={handleNavigate}
            onSubmit={handleSubmitAll}
          />
        </div>
      </div>
    </div>
  );
}

export default ReviewDetailPage;
