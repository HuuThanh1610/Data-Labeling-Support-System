package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ErrorStatsResponse {
    private Long errorTypeId;
    private String errorTypeName;
    private String severity;
    private Long count;
    private Double percentage;
}
