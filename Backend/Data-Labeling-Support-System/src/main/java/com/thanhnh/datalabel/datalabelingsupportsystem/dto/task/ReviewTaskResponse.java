package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import java.time.LocalDateTime;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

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
    private AnnotatorTaskStatus annotatorTaskStatus;
    private ReviewTaskStatus status;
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
