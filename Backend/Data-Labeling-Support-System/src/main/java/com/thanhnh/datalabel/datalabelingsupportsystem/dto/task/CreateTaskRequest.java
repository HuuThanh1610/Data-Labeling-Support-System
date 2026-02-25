package com.thanhnh.datalabel.datalabelingsupportsystem.dto.task;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateTaskRequest {
    @NotNull(message = "Project ID is required")
    private Long projectId;

    @NotNull(message = "Dataset ID is required")
    private Long datasetId;

    @NotNull(message = "Label schema ID is required")
    private Long labelSchemaId;

    private TaskStatus status = TaskStatus.ASSIGNED;

    private LocalDateTime dueDate;
}
