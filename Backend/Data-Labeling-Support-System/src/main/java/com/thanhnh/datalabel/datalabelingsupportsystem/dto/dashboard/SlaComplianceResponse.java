package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaComplianceResponse {
    private long totalTasks;
    private long onTimeTasks;
    private long lateTasks;
    private double onTimeRate;
    private double lateRate;
    private List<SlaUserComplianceResponse> annotatorSla;
    private List<SlaUserComplianceResponse> reviewerSla;
}
