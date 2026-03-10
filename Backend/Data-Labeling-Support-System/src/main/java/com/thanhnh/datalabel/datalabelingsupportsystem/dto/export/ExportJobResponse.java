package com.thanhnh.datalabel.datalabelingsupportsystem.dto.export;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportFormat;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportJobStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExportJobResponse {
    private Long id;
    private Long projectId;
    private String projectName;
    private ExportFormat format;
    private ExportJobStatus status;
    private String fileUrl; // URL để download file export
    private String errorMessage;
    private Long createdById;
    private String createdByName;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
    private Integer totalAnnotations;
    private Integer totalImages;
}
