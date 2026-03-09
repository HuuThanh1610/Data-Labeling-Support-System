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
public class ResubmittedAnnotationResponse {
    private Long annotationId;
    private Long dataItemId;
    private String dataItemFileName;
    private String dataItemFileUrl;
    private Map<String, Object> resultData;
    private Integer timeSpentSeconds;

    // Annotator info
    private Long annotatorId;
    private String annotatorName;
    private LocalDateTime annotatedAt;

    // Task info
    private Long taskId;
    private String taskStatus;

    // Project info
    private Long projectId;
    private String projectName;

    // Previous review info (the REJECTED/NEED_FIX review)
    private Long previousReviewId;
    private String previousReviewStatus;
    private String previousReviewComment;
    private LocalDateTime previousReviewedAt;

    // Has new review after the rejection
    private Boolean hasNewReview;
    private String latestReviewStatus;
}
