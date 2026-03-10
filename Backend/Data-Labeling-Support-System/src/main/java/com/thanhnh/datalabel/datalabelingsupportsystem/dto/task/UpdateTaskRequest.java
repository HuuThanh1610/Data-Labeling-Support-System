package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTaskRequest {
    private String status; // String để support cả AnnotatorTaskStatus và ReviewTaskStatus
    private LocalDateTime dueDate;
}
