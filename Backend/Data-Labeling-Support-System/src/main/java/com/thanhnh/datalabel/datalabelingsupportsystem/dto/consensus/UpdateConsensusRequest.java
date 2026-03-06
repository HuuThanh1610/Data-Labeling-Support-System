package com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateConsensusRequest {
    private Map<String, Object> finalResult;
    private Float approveRate;
    private Boolean isAccepted;
}
