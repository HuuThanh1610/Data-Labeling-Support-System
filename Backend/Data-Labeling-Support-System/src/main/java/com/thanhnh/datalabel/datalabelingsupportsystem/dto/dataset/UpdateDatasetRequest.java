package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "Request to update dataset information")
public class UpdateDatasetRequest {
    @NotBlank(message = "Dataset name is required")
    @Schema(description = "Name of the dataset", example = "Updated Traffic Signs Dataset")
    private String name;
    
    @Schema(description = "Storage URL (optional)", example = "")
    private String storageUrl;
}
