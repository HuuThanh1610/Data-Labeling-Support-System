package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;

public enum MemberRole {
    ANNOTATOR,
    REVIEWER,
    MANAGER;
    
    public static MemberRole fromProjectRole(ProjectRole projectRole) {
        return MemberRole.valueOf(projectRole.name());
    }
    
    public ProjectRole toProjectRole() {
        return ProjectRole.valueOf(this.name());
    }
}
