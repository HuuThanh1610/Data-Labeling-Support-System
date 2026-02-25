package com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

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
}
