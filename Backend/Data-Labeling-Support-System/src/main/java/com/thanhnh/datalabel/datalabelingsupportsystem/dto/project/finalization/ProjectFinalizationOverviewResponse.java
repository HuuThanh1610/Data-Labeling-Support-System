package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectFinalizationOverviewResponse {
    private Long projectId;
    private String projectName;
    private String projectStatus;
    private Boolean readyForFinalization;
    private Boolean alreadyFinalized;
    private Long totalReviewTasks;
    private Long completedReviewTasks;
    private Long totalDataItems;
    private Long totalApprovedOptions;
    private List<ProjectFinalizationDataItemResponse> items;
}
