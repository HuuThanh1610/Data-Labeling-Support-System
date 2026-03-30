package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnnotatorQualityResponse {
    private Long annotatorId;
    private String annotatorName;
    private String annotatorEmail;
    private long totalReviewed;
    private long approvedCount;
    private long rejectedCount;
    private double approvalRate;
    private double rejectionRate;
}
