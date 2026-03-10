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
public class AnnotatorTaskResponse {
    private Long id;
    private Long projectId;
    private String projectName;
    private Long datasetId;
    private String datasetName;
    private Long annotatorId;
    private String annotatorName;
    private String annotatorEmail;
    private String status; // AnnotatorTaskStatus as String
    private LocalDateTime assignedDate;
    private LocalDateTime dueDate;
    private Long totalItems;
    private Long completedItems;
    private Long pendingItems;
    private Double progress;
    private Boolean isOverdue;
}
