package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.CreateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.CreateLabelSchemaRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import lombok.Data;

import java.util.List;

@Data
@Schema(description = "Complete project setup request with all wizard steps")
public class CompleteProjectSetupRequest {

    @Valid
    @Schema(description = "Preferred structure: full project payload used by wizard UI")
    private CreateProjectRequest projectPayload;

    @Schema(description = "IDs of existing datasets selected in wizard")
    private List<Long> selectedDatasetIds;

    @Schema(description = "Project members (annotators and reviewers)")
    private List<ProjectMemberRequest> members;

    // Legacy fields (kept for backward compatibility)
    @Schema(description = "Project name", example = "Traffic Sign Labeling")
    private String name;

    @Schema(description = "Project description", example = "Bounding box for traffic signs")
    private String description;

    @Schema(description = "Project status", example = "DRAFT")
    private ProjectStatus status;

    @Schema(description = "Legacy dataset name to create a single new dataset")
    private String datasetName;

    @Schema(description = "Label schema configuration")
    private CreateLabelSchemaRequest labelSchema;

    @Schema(description = "List of labels to create")
    private List<CreateLabelRequest> labels;

    @Schema(description = "List of guidelines")
    private List<CreateGuidelineRequest> guidelines;
}
