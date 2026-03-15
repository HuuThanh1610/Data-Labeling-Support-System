package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaveAnnotationRequest {
    @NotNull(message = "Data item ID is required")
    private Long dataItemId;

    @NotNull(message = "Result data is required")
    private Map<String, Object> resultData;

    private Integer timeSpentSeconds;
    
    // Task ID is required to link annotation to a specific annotator task
    @NotNull(message = "Annotator task ID is required")
    private Long annotatorTaskId;

    // Optional: labels created by annotator during annotation if not existing yet
    private List<NewLabelRequest> newLabels;
}
