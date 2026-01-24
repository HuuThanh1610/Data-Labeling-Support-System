package com.thanhnh.datalabel.datalabelingsupportsystem.dto.label;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateLabelRequest {
    @NotBlank(message = "Label name is required")
    private String labelName;
    
    private String colorCode;
    
    private String shortcutKey;
}
