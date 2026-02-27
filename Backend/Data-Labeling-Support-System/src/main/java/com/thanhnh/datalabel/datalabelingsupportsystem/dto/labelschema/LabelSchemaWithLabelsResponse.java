package com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabelSchemaWithLabelsResponse {
    private Long id;
    private Long projectId;
    private String schemaName;
    private AnnotationType annotationType;
    private String description;
    private Boolean isActive;
    
    // Danh sách labels thuộc schema này
    private List<LabelResponse> labels = new ArrayList<>();
}
