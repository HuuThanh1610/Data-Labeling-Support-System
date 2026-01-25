package com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateLabelSchemaRequest {
    @NotBlank(message = "Schema name is required")
    private String schemaName;
    
    @NotNull(message = "Annotation type is required")
    private AnnotationType annotationType;
    
    private String description;
}
