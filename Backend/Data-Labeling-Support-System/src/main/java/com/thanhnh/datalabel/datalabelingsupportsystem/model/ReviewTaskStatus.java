package com.thanhnh.datalabel.datalabelingsupportsystem.model;

public enum ReviewTaskStatus {
    ASSIGNED, // Task đã được gán cho reviewer
    IN_PROGRESS, // Reviewer đang thực hiện review
    COMPLETED, // Đã hoàn thành review (approve/reject được lưu trong Review entity)
    ARCHIVED, // Đã lưu trữ (project archived)
    DELETED // Bị xóa do project deleted
}
