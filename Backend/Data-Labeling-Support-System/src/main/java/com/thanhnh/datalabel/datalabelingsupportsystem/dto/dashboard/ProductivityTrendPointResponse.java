package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductivityTrendPointResponse {
    private String periodLabel;
    private long totalAnnotations;
    private long totalTimeSpentSeconds;
    private double avgTimePerAnnotationSeconds;
}
