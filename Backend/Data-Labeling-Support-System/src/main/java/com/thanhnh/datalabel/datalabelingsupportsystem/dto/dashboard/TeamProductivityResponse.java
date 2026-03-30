package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamProductivityResponse {
    private long totalAnnotators;
    private long totalTasks;
    private long completedTasks;
    private long totalAnnotations;
    private long totalTimeSpentSeconds;
    private double avgTimePerAnnotationSeconds;
    private double annotationsPerDay;
    private double taskCompletionRate;
}
