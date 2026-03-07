package com.thanhnh.datalabel.datalabelingsupportsystem.model;

public enum TaskStatus {
    ASSIGNED,      // Task đã được gán nhưng chưa bắt đầu
    IN_PROGRESS,   // Task đang được thực hiện
    SUBMITTED,     // Task đã submit để review
    APPROVED,      // Task đã được approve
    REJECTED,      // Task bị reject
    ARCHIVED,      // Task đã hoàn thành và được lưu trữ (có data annotations cần bảo toàn)
    DELETED        // Task bị xóa do project/dataset bị xóa
}
