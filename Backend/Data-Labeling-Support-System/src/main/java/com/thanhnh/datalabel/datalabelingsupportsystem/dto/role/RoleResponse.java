package com.thanhnh.datalabel.datalabelingsupportsystem.dto.role;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleResponse {
    private Long id;
    private String name;
    private String description;
    private Boolean isSystemRole; // ADMIN, MANAGER, ANNOTATOR, REVIEWER
    private Integer userCount; // Số lượng users có role này
}
