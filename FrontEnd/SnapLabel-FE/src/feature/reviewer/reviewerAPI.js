import { apiClient } from "../../constant/common";

export const fetchSubmittedAnnotations = async () => {
  const response = await apiClient().get("/api/annotations/submitted-tasks");
  return response.data?.data || response.data || [];
};

export const fetchAnnotationById = async (annotationId) => {
  const response = await apiClient().get(`/api/annotations/${annotationId}`);
  return response.data?.data || response.data || null;
};

export const submitReviewDecision = async ({
  annotationId,
  status,
  comment = "",
  errorTypeIds = [],
}) => {
  const response = await apiClient().post("/api/reviews", {
    annotationId,
    status,
    comment,
    errorTypeIds,
  });
  return response.data?.data || response.data || null;
};
