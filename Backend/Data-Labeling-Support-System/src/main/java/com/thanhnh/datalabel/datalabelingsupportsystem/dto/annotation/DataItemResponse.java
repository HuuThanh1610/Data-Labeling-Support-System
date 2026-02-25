package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DataItemResponse {
    private Long id;
    private Long datasetId;
    private String fileName;
    private String fileUrl;
    private Map<String, Object> metadata;
    private boolean hasAnnotation;
    private Long existingAnnotationId;
}
