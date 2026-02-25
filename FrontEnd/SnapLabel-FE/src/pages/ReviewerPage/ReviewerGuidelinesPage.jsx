import React from "react";

const guidelines = [
  {
    id: 1,
    title: "Quy tắc review tổng quát",
    version: "1.0",
    lastUpdated: "2026-02-20",
    content: `# Quy tắc review tổng quát

## Mục tiêu
Đảm bảo chất lượng dữ liệu annotation trước khi đưa vào training model.

## Nguyên tắc cơ bản
1. **Khách quan**: Đánh giá dựa trên guidelines, không dựa trên cảm tính cá nhân
2. **Nhất quán**: Áp dụng cùng tiêu chuẩn cho tất cả annotation
3. **Rõ ràng**: Nếu từ chối, phải ghi nhận xét cụ thể để annotator hiểu và sửa

## Khi nào Duyệt (Approve)
- Label được chọn đúng theo guidelines
- Bounding box bao phủ đúng đối tượng cần annotate
- Độ chính xác đạt yêu cầu (sai số bounding box < 10px)
- Không bỏ sót đối tượng quan trọng

## Khi nào Từ chối (Reject)
- Label sai hoặc không phù hợp
- Bounding box quá lệch, quá rộng hoặc quá hẹp so với đối tượng
- Thiếu annotation trên đối tượng rõ ràng trong ảnh
- Annotation trên vùng sai (background thay vì foreground)

## Lưu ý
- Luôn xem xét toàn bộ hình ảnh trước khi ra quyết định
- Với trường hợp khó, ưu tiên Reject kèm giải thích để annotator xem lại
- Không từ chối vì lý do chủ quan`,
  },
  {
    id: 2,
    title: "Tiêu chuẩn review Bounding Box",
    version: "1.1",
    lastUpdated: "2026-02-24",
    content: `# Tiêu chuẩn review Bounding Box

## Độ chính xác yêu cầu
- Box phải bao quanh toàn bộ đối tượng, bao gồm cả phần bị che khuất một phần
- Padding tối đa cho phép: 10px mỗi chiều
- Không chấp nhận box cắt mất phần đầu hoặc chân của đối tượng

## Các lỗi thường gặp

### Lỗi nghiêm trọng (Reject ngay)
- Box không bao phủ đối tượng chính
- Label sai hoàn toàn
- Bỏ sót đối tượng quan trọng (> 50px trong ảnh)

### Lỗi nhẹ (Có thể Approve nếu tổng thể OK)
- Box hơi rộng thêm 10-20px
- Thiếu annotation đối tượng nhỏ (< 20px)

## Trường hợp đặc biệt
- Đối tượng bị che > 80%: Có thể bỏ qua, không bắt buộc annotate
- Nhiều đối tượng cùng loại: Phải annotate tất cả
- Đối tượng ở rìa ảnh: Box có thể cắt ở viền ảnh, chấp nhận được`,
  },
  {
    id: 3,
    title: "Tiêu chuẩn review Classification",
    version: "1.0",
    lastUpdated: "2026-02-22",
    content: `# Tiêu chuẩn review Classification

## Nguyên tắc
- Label phải phản ánh đúng nội dung chính của ảnh
- Multi-label: Chấp nhận nếu tất cả label đều hợp lệ

## Kiểm tra độ chính xác
1. Xác nhận label chính xác và đầy đủ
2. Với ảnh có nhiều đối tượng: Đảm bảo tất cả đối tượng quan trọng được label
3. Không chấp nhận label "Other" nếu có thể xác định rõ hơn

## Ví dụ cụ thể
- Ảnh chứa cả chó và mèo: Cần có cả label "Dog" và "Cat"
- Ảnh mờ không rõ: Chấp nhận label "Unclear", không Reject
- Ảnh có đối tượng phụ: Không bắt buộc label tất cả, chỉ cần đối tượng chính`,
  },
];

function ReviewerGuidelinesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Guidelines</h1>
        <p className="text-slate-500 text-sm">
          Hướng dẫn tiêu chuẩn review annotation. Vui lòng đọc kỹ trước khi bắt
          đầu.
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
}

export default ReviewerGuidelinesPage;
