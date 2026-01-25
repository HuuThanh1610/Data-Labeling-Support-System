package com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateGuidelineRequest {
    @NotBlank(message = "Title is required")
    private String title;
    
    private String contentMarkdown;
    
    private String attachmentUrl;
}
