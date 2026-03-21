package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectFinalizationSubmitRequest {
    private List<ProjectFinalizationSelectionRequest> selections;
}
