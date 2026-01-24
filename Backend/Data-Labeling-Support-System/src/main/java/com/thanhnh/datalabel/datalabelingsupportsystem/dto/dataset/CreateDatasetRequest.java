package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Data
public class CreateDatasetRequest {
    @NotBlank(message = "Dataset name is required")
    private String name;
    
    private String storageUrl;
    
    private List<MultipartFile> files;
}
