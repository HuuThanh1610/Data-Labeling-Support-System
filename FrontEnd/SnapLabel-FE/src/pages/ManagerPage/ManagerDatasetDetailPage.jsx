import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient } from "../../constant/common";
import { toast } from "react-toastify";

function ManagerDatasetDetailPage() {
  const { projectId, datasetId } = useParams();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const client = apiClient(true);
      try {
        setLoading(true);
        const [resDs, resItems] = await Promise.all([
          client.get(`/projects/${projectId}/datasets/${datasetId}`),
          client.get(`/projects/${projectId}/datasets/${datasetId}/items`),
        ]);
        setDataset(resDs.data);
        setItems(resItems.data || []);
      } catch (err) {
        setError("Không tải được dataset hoặc data items");
        toast.error("Không tải được dataset");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId, datasetId]);

  if (loading) {
    return <p className="text-sm text-slate-600">Đang tải dataset...</p>;
  }
  if (error) {
    return <p className="text-sm text-rose-600">{error}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Dataset Detail</p>
          <h1 className="text-3xl font-semibold text-slate-900">{dataset?.name}</h1>
          <p className="text-sm text-slate-600">
            {dataset?.itemCount !== undefined ? `${dataset.itemCount} items` : ""}
          </p>
        </div>
        <button
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:text-emerald-700"
          onClick={() => navigate(-1)}
        >
          Quay lại
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-lg border border-slate-100 bg-white p-2 shadow-sm">
            <div className="aspect-square overflow-hidden rounded-md bg-slate-100">
              {item.fileUrl ? (
                <img
                  src={item.fileUrl}
                  alt={item.fileName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://via.placeholder.com/150?text=No+Preview";
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No preview
                </div>
              )}
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-800 break-all">
              {item.fileName}
            </p>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-slate-500 col-span-full">Chưa có data item.</p>
        )}
      </div>
    </div>
  );
}

export default ManagerDatasetDetailPage;
