import React from "react";

const guidelines = [
  {
    id: 1,
    title: "Hướng dẫn gán nhãn tổng quát",
    version: "1.2",
    lastUpdated: "2026-02-20",
    content: `# Hướng dẫn gán nhãn tổng quát

## Tổng quan
Tài liệu này cung cấp hướng dẫn đầy đủ để gán nhãn hình ảnh trong dự án.

## Nguyên tắc cơ bản
1. **Chính xác**: Ưu tiên độ chính xác hơn tốc độ
2. **Nhất quán**: Sử dụng cùng tiêu chí gán nhãn xuyên suốt dự án
3. **Rõ ràng**: Nếu không chắc, hãy đọc lại hướng dẫn hoặc hỏi người phụ trách

## Tiêu chuẩn chất lượng
- Hình ảnh phải hiển thị rõ ràng và nhận diện được
- Nhãn phải chính xác và cụ thể
- Có thể gán nhiều nhãn khi phù hợp

## Lỗi thường gặp cần tránh
- Không đoán mò khi không chắc chắn
- Không bỏ qua các trường hợp khó mà không xem xét kỹ
- Không gán nhãn dựa trên giả định cá nhân

## Khi nào nên bỏ qua
Bỏ qua một mục nếu:
- Hình ảnh bị hỏng hoặc không đọc được
- Nội dung không phù hợp hoặc có hại
- Không thể đưa ra quyết định chắc chắn dù đã đọc hướng dẫn`,
  },
  {
    id: 2,
    title: "Hướng dẫn phân loại động vật",
    version: "2.0",
    lastUpdated: "2026-02-24",
    content: `# Hướng dẫn phân loại động vật

## Các danh mục

### Chó
- **Mô tả**: Tất cả các loài chó hoang dã và thuần dưỡng
- **Ví dụ**: Becgie, Golden Retriever, Chó sói, Cáo
- **Đặc điểm nhận dạng**: Bốn chân, tai nhọn, đuôi, hình dạng mõm

### Mèo
- **Mô tả**: Tất cả các loài mèo hoang dã và thuần dưỡng
- **Ví dụ**: Mèo nhà, Sư tử, Hổ, Báo, Linh miêu
- **Đặc điểm nhận dạng**: Móng vuốt co được, râu, cột sống linh hoạt

### Chim
- **Mô tả**: Tất cả các loài chim
- **Ví dụ**: Đại bàng, Chim sẻ, Vẹt, Cú, Chim cánh cụt
- **Đặc điểm nhận dạng**: Cánh, mỏ, lông vũ, hai chân

### Động vật khác
- **Mô tả**: Động vật không thuộc các danh mục trên
- **Ví dụ**: Voi, Gấu, Thỏ, Thằn lằn, Cá
- **Lưu ý**: Khi không chắc chắn, hãy dùng danh mục này

## Lưu ý khi gán nhãn
1. Đọc kỹ toàn bộ hướng dẫn trước khi bắt đầu
2. Nghỉ ngơi định kỳ để duy trì sự tập trung
3. Kiểm tra lại lựa chọn trước khi chuyển sang ảnh tiếp theo
4. Báo cáo các trường hợp không rõ ràng hoặc bất thường`,
  },
];

const GuidelinesPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Guidelines</h1>
        <p className="text-slate-500 text-sm">
          Vui lòng đọc kỹ hướng dẫn trước khi bắt đầu gán nhãn.
        </p>
      </div>

      {guidelines.map((g) => (
        <div
          key={g.id}
          className="bg-white rounded-xl shadow-sm border border-slate-100"
        >
          <div className="p-6 border-b border-slate-100 flex items-start justify-between">
            <h2 className="text-lg font-semibold text-slate-800">{g.title}</h2>
            <span className="text-xs text-slate-400 whitespace-nowrap ml-4 mt-1">
              v{g.version} - {g.lastUpdated}
            </span>
          </div>
          <div className="p-6">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
              {g.content}
            </pre>
          </div>
        </div>
      ))}
    </div>
  );
};

export default GuidelinesPage;
