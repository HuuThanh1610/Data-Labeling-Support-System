package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.CreateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.CreateLabelSchemaRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@Schema(description = "Complete project setup request with all wizard steps")
public class CompleteProjectSetupRequest {
    
    // Step 1: Project Info
    @NotBlank(message = "Project name is required")
    @Schema(description = "Project name", example = "Traffic Sign Labeling")
    private String name;
    
    @Schema(description = "Project description", example = "Bounding box for traffic signs")
    private String description;
    
    @NotNull(message = "Project status is required")
    @Schema(description = "Project status", example = "DRAFT")
    private ProjectStatus status;
    
    // Step 2: Dataset Info (without files - files uploaded separately)
    @Schema(description = "Dataset name", example = "Traffic Signs Dataset")
    private String datasetName;
    
    @Schema(description = "Dataset storage URL")
    private String datasetStorageUrl;
    
    // Step 3: Label Schema
    @Schema(description = "Label schema configuration")
    private CreateLabelSchemaRequest labelSchema;
    
    // Step 4: Labels
    @Schema(description = "List of labels to create")
    private List<CreateLabelRequest> labels;
    
    // Step 5: Guidelines
    @Schema(description = "List of guidelines")
    private List<CreateGuidelineRequest> guidelines;
}
