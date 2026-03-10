package com.thanhnh.datalabel.datalabelingsupportsystem.dto.export;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportFormat;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExportRequest {
    @NotNull(message = "Export format is required")
    private ExportFormat format; // COCO, YOLO, VOC, JSON

    private Boolean onlyApprovedAnnotations = true; // Chỉ export annotation đã approved

    private Boolean includeImageUrls = true; // Include URLs hoặc download images (future)

    private Boolean includeConsensus = false; // Include annotation consensus data

    private String description; // Mô tả cho export job
}
