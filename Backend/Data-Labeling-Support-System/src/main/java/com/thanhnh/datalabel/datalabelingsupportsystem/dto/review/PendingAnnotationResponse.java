package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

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
public class PendingAnnotationResponse {
    private Long annotationId;
    private Long dataItemId;
    private String dataItemFileName;
    private String dataItemFileUrl;
    private Long annotatorId;
    private String annotatorName;
    private Map<String, Object> resultData;
    private Integer timeSpentSeconds;
    private LocalDateTime annotatedAt;
    private Long projectId;
    private String projectName;
}
