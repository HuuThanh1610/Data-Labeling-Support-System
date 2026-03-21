package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewTaskResponse {
    private Long id;
    private Long annotatorTaskId;
    private Long projectId;
    private String projectName;
    private Long reviewerId;
    private String reviewerName;
    private String reviewerEmail;
    private Long annotatorId;
    private String annotatorName;
    private String annotatorTaskStatus; // AnnotatorTaskStatus as String
    private String status; // ReviewTaskStatus as String
    private LocalDateTime assignedDate;
    private LocalDateTime dueDate;
    private Long totalAnnotations;
    private Long reviewedAnnotations;
    private Long approvedAnnotations;
    private Long rejectedAnnotations;
    private Long pendingAnnotations;
    private Double progress;
    private Boolean isOverdue;
}
