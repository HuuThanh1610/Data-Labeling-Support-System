package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetResponse {
    private Long id;
    private Long projectId; // Can be null for independent datasets (backward compatibility - first project)
    private List<Long> projectIds; // List of all projects this dataset is attached to
    private String name;
    private String storageUrl;
    private Integer itemCount;
    
    // Constructor for backward compatibility
    public DatasetResponse(Long id, Long projectId, String name, String storageUrl, Integer itemCount) {
        this.id = id;
        this.projectId = projectId;
        this.projectIds = projectId != null ? List.of(projectId) : new ArrayList<>();
        this.name = name;
        this.storageUrl = storageUrl;
        this.itemCount = itemCount;
    }
}
