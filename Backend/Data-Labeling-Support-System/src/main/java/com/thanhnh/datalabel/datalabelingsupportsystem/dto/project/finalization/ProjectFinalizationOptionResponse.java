package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization;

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
public class ProjectFinalizationOptionResponse {
    private Long annotationId;
    private Long annotatorTaskId;
    private Long annotatorId;
    private String annotatorName;
    private Map<String, Object> resultData;
    private Long latestReviewId;
    private LocalDateTime latestReviewedAt;
}
