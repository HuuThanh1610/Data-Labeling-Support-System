package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.UpdateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.DatasetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/datasets")
@RequiredArgsConstructor
@Tag(name = "Independent Datasets", description = "Independent dataset management endpoints (not attached to any project)")
public class IndependentDatasetController {

    private final DatasetService datasetService;

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create independent dataset", description = "Create a new dataset without attaching it to any project. Upload files to Cloudinary (ZIP or multiple images).")
    public ResponseEntity<DatasetResponse> createIndependentDataset(
            @RequestParam String name,
            @RequestParam(required = false) List<MultipartFile> files) {

        CreateDatasetRequest request = new CreateDatasetRequest();
        request.setName(name);
        request.setFiles(files);

        DatasetResponse response = datasetService.createIndependentDataset(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get all datasets", description = "Retrieve all datasets (both independent and attached to projects)")
    public ResponseEntity<List<DatasetResponse>> getAllDatasets() {
        return ResponseEntity.ok(datasetService.getAllDatasets());
    }

    @GetMapping("/independent")
    @Operation(summary = "Get independent datasets", description = "Retrieve only independent datasets")
    public ResponseEntity<List<DatasetResponse>> getIndependentDatasets() {
        return ResponseEntity.ok(datasetService.getIndependentDatasets());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get dataset by ID", description = "Retrieve a specific dataset by its ID")
    public ResponseEntity<DatasetResponse> getDatasetById(@PathVariable Long id) {
        return ResponseEntity.ok(datasetService.getDatasetById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Update dataset", description = "Update dataset information")
    public ResponseEntity<DatasetResponse> updateDataset(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDatasetRequest request) {
        return ResponseEntity.ok(datasetService.updateDataset(id, request));
    }

    @PostMapping("/{id}/attach-to-project/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Attach dataset to project", description = "Liên kết dataset vào project và áp dụng lifecycle task của project.")
    public ResponseEntity<DatasetResponse> attachDatasetToProject(
            @PathVariable Long id,
            @PathVariable Long projectId,
            @RequestParam LocalDateTime endDate) {
        datasetService.linkDatasetToProject(projectId, id, endDate);
        return ResponseEntity.ok(datasetService.getDatasetById(id));
    }

    @DeleteMapping("/{id}/detach-from-project/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Detach dataset from project", description = "Gỡ liên kết dataset khỏi project và áp dụng lifecycle task của project.")
    public ResponseEntity<DatasetResponse> detachDatasetFromProject(
            @PathVariable Long id,
            @PathVariable Long projectId) {
        datasetService.unlinkDatasetFromProject(projectId, id);
        return ResponseEntity.ok(datasetService.getDatasetById(id));
    }

    @PostMapping(value = "/{id}/upload-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Upload files to independent dataset", description = "Upload additional files to Cloudinary for independent dataset. Supports ZIP files or multiple images.")
    public ResponseEntity<DatasetResponse> uploadFilesToIndependentDataset(
            @PathVariable Long id,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        return ResponseEntity.ok(datasetService.uploadFilesToIndependentDataset(id, files));
    }

    @PutMapping(value = "/{id}/replace-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Replace all dataset files", description = "Replace all existing files with new ones. Old files are deleted from Cloudinary. Upload new files (ZIP or multiple images).")
    public ResponseEntity<DatasetResponse> replaceIndependentDatasetFiles(
            @PathVariable Long id,
            @RequestPart(value = "files") List<MultipartFile> files) {
        return ResponseEntity.ok(datasetService.replaceDatasetFiles(id, files));
    }

    @GetMapping("/{id}/items")
    @Operation(summary = "Get data items")
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDataItems(
            @PathVariable Long id) {
        return ResponseEntity.ok(datasetService.getDataItemsByDataset(id));
    }

    @GetMapping("/{id}/files")
    @Operation(
        summary = "Get dataset files",
        description = "Get all files in dataset. Returns DataItems if initialized, otherwise fetches from Cloudinary. Returns Cloudinary CDN URLs."
    )
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDatasetFiles(
            @PathVariable Long id) {
        return ResponseEntity.ok(datasetService.getDatasetFiles(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete dataset", description = "Soft delete a dataset. Removes all files from Cloudinary and marks data items as deleted in database.")
    public ResponseEntity<Void> deleteDataset(@PathVariable Long id) {
        datasetService.deleteDataset(id);
        return ResponseEntity.noContent().build();
    }
    
    @DeleteMapping("/{id}/items")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
        summary = "Delete data items", 
        description = "Delete one or more images/items from dataset. Removes files from Cloudinary and soft deletes items in database."
    )
    public ResponseEntity<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DeleteDataItemsResponse> deleteDataItems(
            @PathVariable Long id,
            @Valid @RequestBody com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DeleteDataItemsRequest request) {
        
        com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DeleteDataItemsResponse response = 
                datasetService.deleteDataItems(id, request.getDataItemIds());
        
        return ResponseEntity.ok(response);
    }
}