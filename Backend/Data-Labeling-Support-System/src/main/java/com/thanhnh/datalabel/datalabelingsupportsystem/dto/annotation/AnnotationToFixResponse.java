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
public class AnnotationToFixResponse {
    private Long annotationId;
    private Long dataItemId;
    private String dataItemFileName;
    private String dataItemFileUrl;
    private Map<String, Object> resultData;
    private Integer timeSpentSeconds;
    private LocalDateTime annotatedAt;

    // Task info
    private Long taskId;
    private String taskStatus;

    // Project info
    private Long projectId;
    private String projectName;

    // Review info
    private Long reviewId;
    private String reviewStatus;
    private String reviewComment;
    private Long reviewerId;
    private String reviewerName;
    private LocalDateTime reviewedAt;
}
