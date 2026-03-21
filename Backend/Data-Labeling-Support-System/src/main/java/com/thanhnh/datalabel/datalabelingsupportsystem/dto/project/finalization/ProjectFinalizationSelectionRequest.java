package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectFinalizationSelectionRequest {
    @NotNull(message = "dataItemId is required")
    private Long dataItemId;
    private Long annotationId;
}
