package com.thanhnh.datalabel.datalabelingsupportsystem.dto.label;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateLabelRequest {
    // ID của label, nếu null thì tạo mới, nếu có thì update
    private Long id;
    
    @NotBlank(message = "Label name is required")
    private String labelName;
    
    private String colorCode;
    
    private String shortcutKey;
    
    // Schema ID mà label này thuộc về
    private Long schemaId;
}
