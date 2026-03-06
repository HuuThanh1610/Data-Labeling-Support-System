package com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ConsensusResponse {
    private Long id;
    private Long dataItemId;
    private String dataItemFileName;
    private Long taskId;
    private Map<String, Object> finalResult;
    private Float approveRate;
    private Boolean isAccepted;
    private LocalDateTime decidedAt;
}
