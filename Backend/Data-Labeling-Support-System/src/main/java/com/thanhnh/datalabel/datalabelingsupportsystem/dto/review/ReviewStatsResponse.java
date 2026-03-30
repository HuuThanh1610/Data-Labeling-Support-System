package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewStatsResponse {
    private long totalAnnotations;
    private long pendingReview;
    private long approved;
    private long rejected;
    private long needFix;
    private double reviewCompletionRate;
}
