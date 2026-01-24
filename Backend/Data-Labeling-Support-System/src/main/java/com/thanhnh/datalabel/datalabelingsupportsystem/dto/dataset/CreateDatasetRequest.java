package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Data
public class CreateDatasetRequest {
    @NotBlank(message = "Dataset name is required")
    @Schema(description = "Name of the dataset", example = "Traffic Signs Dataset")
    private String name;
    
    @Schema(description = "Storage URL (optional)", example = "")
    private String storageUrl;
    
    @Schema(description = "Upload files (ZIP file or multiple image files)", type = "array", format = "binary")
    private List<MultipartFile> files;
}
