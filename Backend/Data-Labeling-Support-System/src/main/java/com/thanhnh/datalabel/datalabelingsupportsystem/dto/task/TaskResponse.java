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
public class TaskResponse {
    private Long id;
    private Long projectId;
    private String projectName;
    private Long datasetId;
    private String datasetName;
    private Long labelSchemaId;
    private String labelSchemaName;
    private AnnotatorTaskStatus status;
    private LocalDateTime dueDate;
    private long totalDataItems;
    private long annotatedItems;
    private double progress;
}
