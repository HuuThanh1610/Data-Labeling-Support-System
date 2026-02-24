package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetResponse {
    private Long id;
    private Long projectId; // Can be null for independent datasets
    private String name;
    private String storageUrl;
    private Integer itemCount;
}
