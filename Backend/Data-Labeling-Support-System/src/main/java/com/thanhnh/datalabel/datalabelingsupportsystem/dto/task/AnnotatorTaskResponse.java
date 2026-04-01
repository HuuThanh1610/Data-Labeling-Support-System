package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import java.time.LocalDateTime;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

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
    private AnnotatorTaskStatus status;
    private LocalDateTime assignedDate;
    private LocalDateTime dueDate;
    private Long totalItems;
    private Long completedItems;
    private Long pendingItems;
    private Double progress;
    private Boolean isOverdue;
}
