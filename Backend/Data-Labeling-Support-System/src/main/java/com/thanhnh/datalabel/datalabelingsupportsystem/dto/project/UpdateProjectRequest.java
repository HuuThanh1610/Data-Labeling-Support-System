package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.UpdateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.UpdateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class UpdateProjectRequest {
    @NotBlank(message = "Project name is required")
    private String name;
    
    private String description;
    
    @NotNull(message = "Project status is required")
    private ProjectStatus status;
    
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    
    // Manager ID - nếu truyền thì sẽ thay đổi manager của project
    private Long managerId;
    
    // Danh sách thành viên dự án (annotators và reviewers)
    // Nếu có thì sẽ cập nhật lại danh sách thành viên
    private List<ProjectMemberRequest> members;
    
    // Danh sách dataset IDs - nếu có thì sẽ cập nhật lại datasets cho project
    // Nếu null thì không cập nhật datasets
    private List<Long> datasetIds;
    
    // Danh sách label schema IDs - nếu có thì sẽ cập nhật lại label schemas cho project
    // Nếu null thì không cập nhật label schemas
    private List<Long> labelSchemaIds;
    
    // Danh sách labels cần cập nhật (bao gồm tạo mới và chỉnh sửa)
    // Nếu null thì không cập nhật labels
    private List<UpdateLabelRequest> labels;
    
    // Danh sách guidelines cần cập nhật (bao gồm tạo mới và chỉnh sửa)
    // Nếu null thì không cập nhật guidelines
    private List<UpdateGuidelineRequest> guidelines;
}
