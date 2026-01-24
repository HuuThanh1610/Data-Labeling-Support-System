package com.thanhnh.datalabel.datalabelingsupportsystem.dto.label;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabelResponse {
    private Long id;
    private Long schemaId;
    private String labelName;
    private String colorCode;
    private String shortcutKey;
}
