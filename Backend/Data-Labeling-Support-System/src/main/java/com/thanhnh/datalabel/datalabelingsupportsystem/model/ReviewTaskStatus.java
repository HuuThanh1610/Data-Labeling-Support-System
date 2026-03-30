package com.thanhnh.datalabel.datalabelingsupportsystem.model;

public enum ReviewTaskStatus {
    ASSIGNED, // Task đã được gán cho reviewer
    PENDING_REVIEW, // Annotator task đã SUBMITTED, đang chờ reviewer bắt đầu review
    WAITING_RELABEL_RESULT, // Reviewer đã request re-label, đang chờ annotator submit lại
    IN_PROGRESS, // Reviewer đang thực hiện review
    COMPLETED, // Đã hoàn thành review (approve/reject được lưu trong Review entity)
    ARCHIVED, // Đã lưu trữ (project archived)
    DELETED // Bị xóa do project deleted
}
