package com.thanhnh.datalabel.datalabelingsupportsystem.model;

public enum AnnotatorTaskStatus {
    ASSIGNED, // Task đã được gán cho annotator
    IN_PROGRESS, // Annotator đang thực hiện label
    SUBMITTED, // Đã submit, chờ reviewer review
    REWORK_REQUIRED, // Reviewer đã hoàn thành review nhưng có annotation bị reject, cần đánh nhãn lại
    RELABEL_SUBMITTED, // Đã submit lại sau khi re-label, chờ reviewer review vòng re-review
    ARCHIVED, // Đã lưu trữ (dataset removed hoặc project archived)
    DELETED // Bị xóa do project/dataset deleted
}
