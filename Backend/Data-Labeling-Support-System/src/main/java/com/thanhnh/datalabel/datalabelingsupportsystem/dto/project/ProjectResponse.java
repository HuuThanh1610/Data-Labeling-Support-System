package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaWithLabelsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {
    private Long id;
    private Long managerId;
    private String managerName;
    private String name;
    private String description;
    private ProjectStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    
    // Danh sách thành viên dự án
    private List<ProjectMemberResponse> members;
    
    // Danh sách dataset IDs
    private List<Long> datasetIds = new ArrayList<>();
    
    // Danh sách label schemas với labels
    private List<LabelSchemaWithLabelsResponse> labelSchemas = new ArrayList<>();
    
    // Danh sách guidelines
    private List<GuidelineResponse> guidelines = new ArrayList<>();
}
