package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class CreateProjectRequest {
    @NotBlank(message = "Project name is required")
    private String name;
    
    private String description;
    
    @NotNull(message = "Project status is required")
    private ProjectStatus status;
    
    // Manager ID - nếu không truyền sẽ lấy từ current user
    private Long managerId;
    
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    
    // Danh sách thành viên dự án (annotators và reviewers)
    private List<ProjectMemberRequest> members;
}
