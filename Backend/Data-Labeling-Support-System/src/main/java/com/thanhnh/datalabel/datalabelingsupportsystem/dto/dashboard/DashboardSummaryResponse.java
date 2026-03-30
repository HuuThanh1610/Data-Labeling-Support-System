package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardSummaryResponse {
    private QualityOverviewResponse qualityOverview;
    private TeamProductivityResponse teamProductivity;
    private SlaComplianceResponse slaCompliance;
}
