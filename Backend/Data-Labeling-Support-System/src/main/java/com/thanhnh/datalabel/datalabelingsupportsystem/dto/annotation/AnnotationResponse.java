package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import java.time.LocalDateTime;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnnotationResponse {
    private Long id;
    // Null means this annotation has not been reviewed in current reviewer-task context yet.
    private Long reviewId;
    private Long taskId;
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
