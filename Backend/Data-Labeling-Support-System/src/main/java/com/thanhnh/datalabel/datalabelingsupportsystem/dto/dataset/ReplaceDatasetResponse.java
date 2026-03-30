package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReplaceDatasetResponse {
    private Long projectId;
    private Long oldDatasetId;
    private String oldDatasetName;
    private Long newDatasetId;
    private String newDatasetName;
    private String message;
    private List<Long> updatedTaskIds;
    private List<Long> archivedTaskIds;
    private List<Long> createdTaskIds;
}
