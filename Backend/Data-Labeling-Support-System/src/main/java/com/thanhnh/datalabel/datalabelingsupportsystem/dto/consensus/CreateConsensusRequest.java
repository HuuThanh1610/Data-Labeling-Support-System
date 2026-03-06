package com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateConsensusRequest {
    @NotNull(message = "Data item ID is required")
    private Long dataItemId;

    @NotNull(message = "Task ID is required")
    private Long taskId;

    @NotNull(message = "Final result is required")
    private Map<String, Object> finalResult;

    private Float approveRate;

    private Boolean isAccepted;
}
