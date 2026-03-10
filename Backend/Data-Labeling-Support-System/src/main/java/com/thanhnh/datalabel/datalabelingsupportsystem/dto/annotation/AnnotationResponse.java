package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnnotationResponse {
    private Long id;
    private Long taskId;
    private Long projectId;
    private String projectName;
    private Long datasetId;
    private String datasetName;
    private Long dataItemId;
    private String dataItemFileName;
    private String dataItemFileUrl;
    private Long annotatorId;
    private String annotatorName;
    private Map<String, Object> resultData;
    private Integer timeSpentSeconds;
    private LocalDateTime createdAt;
    private String reviewStatus;
    private String reviewComment;
}
