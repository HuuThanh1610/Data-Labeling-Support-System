package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LinkDatasetResponse {
    private Long projectId;
    private Long datasetId;
    private String datasetName;
    private String message;
    private List<Long> createdTaskIds;
}
