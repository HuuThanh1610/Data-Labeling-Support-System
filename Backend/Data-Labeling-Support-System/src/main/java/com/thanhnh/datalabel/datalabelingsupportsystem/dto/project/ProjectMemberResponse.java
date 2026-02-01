package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjectMemberResponse {
    private Long userId;
    private String userName;
    private String email;
    private MemberRole role; // ANNOTATOR, REVIEWER, MANAGER
}
