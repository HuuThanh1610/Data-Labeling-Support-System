package com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectFinalizationSubmitResponse {
    private Long projectId;
    private Long consensusCreated;
    private Long nullConsensusCreated;
    private String projectStatus;
    private LocalDateTime finalizedAt;
}
