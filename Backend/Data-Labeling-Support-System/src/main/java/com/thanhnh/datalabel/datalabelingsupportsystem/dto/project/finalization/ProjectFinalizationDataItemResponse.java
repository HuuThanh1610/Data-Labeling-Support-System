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
public class ProjectFinalizationDataItemResponse {
    private Long dataItemId;
    private String fileName;
    private String fileUrl;
    private Long datasetId;
    private String datasetName;
    private Boolean requiresSelection;
    private Long approvedOptionCount;
    private Long representativeAnnotatorTaskId;
    private List<ProjectFinalizationOptionResponse> approvedOptions;
}
