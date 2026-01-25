package com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabelSchemaResponse {
    private Long id;
    private Long projectId;
    private String schemaName;
    private AnnotationType annotationType;
    private String description;
    private Boolean isActive;
}
