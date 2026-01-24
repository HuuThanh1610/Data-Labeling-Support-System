package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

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
}
