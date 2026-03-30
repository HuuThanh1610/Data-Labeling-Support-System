package com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateGuidelineRequest {
    // ID của guideline, nếu null thì tạo mới, nếu có thì update
    private Long id;
    
    @NotBlank(message = "Title is required")
    private String title;
    
    private String contentMarkdown;
    
    private String attachmentUrl;
}
