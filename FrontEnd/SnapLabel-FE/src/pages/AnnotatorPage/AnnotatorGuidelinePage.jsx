import React from "react";

const guidelines = [
  { title: "Bounding Box", rule: "Bao trọn đối tượng, hạn chế nền thừa" },
  { title: "Occlusion", rule: "Nếu vật bị che khuất, box sát phần nhìn thấy" },
  { title: "Blur", rule: "Nếu quá mờ, gắn nhãn 'uncertain'" },
];

function AnnotatorGuidelinePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Guidelines</h1>
        <p className="text-sm text-slate-500">Xem hướng dẫn và label set áp dụng (data giả lập).</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Label Set</h3>
          <div className="flex flex-wrap gap-2">
            {["Person", "Vehicle", "Traffic Light", "Sign", "Bike"].map((l) => (
              <span key={l} className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                {l}
              </span>
            ))}
          </div>
        </div>
        <div className="card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Examples</h3>
          <p className="text-sm text-slate-600">Chưa có ảnh mẫu · sẽ hiển thị khi backend cung cấp.</p>
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Quy tắc chính</h3>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
          {guidelines.map((g) => (
            <li key={g.title}>
              <span className="font-semibold">{g.title}:</span> {g.rule}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default AnnotatorGuidelinePage;
