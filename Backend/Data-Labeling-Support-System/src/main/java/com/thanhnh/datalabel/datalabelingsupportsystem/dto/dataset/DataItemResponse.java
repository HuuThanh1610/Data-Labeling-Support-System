package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DataItemResponse {
    private Long id;
    private Long datasetId;
    private String fileName;
    private String fileUrl;
    private Map<String, Object> metadata;
}
