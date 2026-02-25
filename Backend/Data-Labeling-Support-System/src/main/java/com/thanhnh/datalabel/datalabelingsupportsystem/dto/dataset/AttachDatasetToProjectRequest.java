package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
@Schema(description = "Request to attach an independent dataset to a project")
public class AttachDatasetToProjectRequest {
    @NotNull(message = "Project ID is required")
    @Schema(description = "ID of the project to attach the dataset to", example = "1")
    private Long projectId;
}
