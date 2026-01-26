package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Data
@Schema(description = "Request to upload files to an existing dataset")
public class UploadFilesToDatasetRequest {
    
    @Schema(description = "Upload files (ZIP file or multiple image files)", type = "array", format = "binary")
    private List<MultipartFile> files;
}
