import React from "react";

const DrawingInstructions = ({ isDrawing }) => {
  return (
    <div className="mt-2 text-xs text-slate-500 text-center space-y-1">
      <div>
        {isDrawing
          ? "Nhấp 4 điểm để tạo khung • Esc để huỷ"
          : "Nhấp vào khung để chọn • Delete để xoá"}
      </div>
      <div className="text-[10px] text-slate-400">
        Giữ Space + Kéo để di chuyển • Cuộn để zoom
      </div>
    </div>
  );
};

export default DrawingInstructions;
