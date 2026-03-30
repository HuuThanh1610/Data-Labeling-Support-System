package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnnotationStatsResponse {
    private long totalItems;
    private long annotatedItems;
    private long pendingItems;
    private long approvedItems;
    private long rejectedItems;
    private long needFixItems;
    private double completionPercentage;
}
