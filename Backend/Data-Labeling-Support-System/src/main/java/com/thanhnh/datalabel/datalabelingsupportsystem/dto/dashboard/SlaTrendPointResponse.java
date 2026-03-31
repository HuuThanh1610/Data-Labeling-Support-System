package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaTrendPointResponse {
    private String periodLabel;
    private long totalTasks;
    private long onTimeTasks;
    private long lateTasks;
    private double onTimeRate;
}
