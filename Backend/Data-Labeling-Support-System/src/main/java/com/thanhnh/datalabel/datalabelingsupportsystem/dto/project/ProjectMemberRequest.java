package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProjectMemberRequest {
    @NotNull(message = "User ID is required")
    private Long userId;
    
    @NotNull(message = "Role is required")
    private MemberRole role; // ANNOTATOR, REVIEWER, MANAGER
}
