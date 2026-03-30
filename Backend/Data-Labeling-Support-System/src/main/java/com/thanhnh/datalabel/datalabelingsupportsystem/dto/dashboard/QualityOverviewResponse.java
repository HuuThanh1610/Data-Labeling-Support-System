package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QualityOverviewResponse {
    private long totalReviewed;
    private long approvedCount;
    private long rejectedCount;
    private double approvalRate;
    private double rejectionRate;
}
