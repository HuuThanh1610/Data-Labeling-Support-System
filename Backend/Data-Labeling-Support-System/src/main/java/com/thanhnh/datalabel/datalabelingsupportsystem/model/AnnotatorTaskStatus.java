package com.thanhnh.datalabel.datalabelingsupportsystem.model;

public enum AnnotatorTaskStatus {
    ASSIGNED, // Task đã được gán cho annotator
    IN_PROGRESS, // Annotator đang thực hiện label
    SUBMITTED, // Đã submit, chờ reviewer review
    ARCHIVED, // Đã lưu trữ (dataset removed hoặc project archived)
    DELETED // Bị xóa do project/dataset deleted
}
