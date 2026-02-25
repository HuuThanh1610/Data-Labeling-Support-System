package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTaskRequest {
    private TaskStatus status;
    private LocalDateTime dueDate;
}
