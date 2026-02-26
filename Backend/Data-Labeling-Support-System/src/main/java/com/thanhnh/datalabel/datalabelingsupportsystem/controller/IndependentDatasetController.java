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

import java.util.List;

@RestController
@RequestMapping("/datasets")
@RequiredArgsConstructor
@Tag(name = "Independent Datasets", description = "Independent dataset management endpoints (not attached to any project)")
public class IndependentDatasetController {
    private final DatasetService datasetService;

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create independent dataset", description = "Create a new dataset without attaching it to any project")
    public ResponseEntity<DatasetResponse> createIndependentDataset(
            @RequestParam @io.swagger.v3.oas.annotations.Parameter(description = "Dataset name") String name,
            @RequestParam(required = false) @io.swagger.v3.oas.annotations.Parameter(description = "Storage URL") String storageUrl,
            @RequestParam(required = false) @io.swagger.v3.oas.annotations.Parameter(
                description = "Upload files (ZIP or multiple images)", 
                content = @io.swagger.v3.oas.annotations.media.Content(
                    mediaType = "multipart/form-data"
                )
            ) List<MultipartFile> files) {
        
        CreateDatasetRequest request = new CreateDatasetRequest();
        request.setName(name);
        request.setStorageUrl(storageUrl);
        request.setFiles(files);
        
        DatasetResponse response = datasetService.createIndependentDataset(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get all datasets", description = "Retrieve all datasets (both independent and attached to projects)")
    public ResponseEntity<List<DatasetResponse>> getAllDatasets() {
        List<DatasetResponse> datasets = datasetService.getAllDatasets();
        return ResponseEntity.ok(datasets);
    }

    @GetMapping("/independent")
    @Operation(summary = "Get independent datasets", description = "Retrieve only independent datasets (not attached to any project)")
    public ResponseEntity<List<DatasetResponse>> getIndependentDatasets() {
        List<DatasetResponse> datasets = datasetService.getIndependentDatasets();
        return ResponseEntity.ok(datasets);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get dataset by ID", description = "Retrieve a specific dataset by its ID")
    public ResponseEntity<DatasetResponse> getDatasetById(@PathVariable Long id) {
        DatasetResponse dataset = datasetService.getDatasetById(id);
        return ResponseEntity.ok(dataset);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Update dataset", description = "Update dataset information (name, storage URL)")
    public ResponseEntity<DatasetResponse> updateDataset(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDatasetRequest request) {
        DatasetResponse response = datasetService.updateDataset(id, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/attach-to-project/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Attach dataset to project", description = "Attach an independent dataset to a specific project")
    public ResponseEntity<DatasetResponse> attachDatasetToProject(
            @PathVariable Long id,
            @PathVariable Long projectId) {
        DatasetResponse response = datasetService.attachDatasetToProject(id, projectId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}/detach-from-project/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Detach dataset from project", description = "Detach a dataset from a specific project")
    public ResponseEntity<DatasetResponse> detachDatasetFromProject(
            @PathVariable Long id,
            @PathVariable Long projectId) {
        DatasetResponse response = datasetService.detachDatasetFromProject(id, projectId);
        return ResponseEntity.ok(response);
    }

    @PostMapping(value = "/{id}/upload-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
        summary = "Upload files to independent dataset", 
        description = "Upload files (ZIP or multiple images) to an independent dataset"
    )
    public ResponseEntity<DatasetResponse> uploadFilesToIndependentDataset(
            @PathVariable Long id,
            @RequestPart(value = "files", required = false) 
            @io.swagger.v3.oas.annotations.Parameter(
                description = "Upload files (ZIP file or multiple image files)",
                content = @io.swagger.v3.oas.annotations.media.Content(
                    mediaType = "multipart/form-data"
                )
            ) List<MultipartFile> files) {
        
        DatasetResponse response = datasetService.uploadFilesToIndependentDataset(id, files);
        return ResponseEntity.ok(response);
    }

    @PutMapping(value = "/{id}/replace-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
        summary = "Replace all dataset files", 
        description = "Replace all existing files in independent dataset with new files (old files will be deleted)"
    )
    public ResponseEntity<DatasetResponse> replaceIndependentDatasetFiles(
            @PathVariable Long id,
            @RequestPart(value = "files") 
            @io.swagger.v3.oas.annotations.Parameter(
                description = "New files to replace old ones (ZIP file or multiple image files)",
                content = @io.swagger.v3.oas.annotations.media.Content(
                    mediaType = "multipart/form-data"
                )
            ) List<MultipartFile> files) {
        
        DatasetResponse response = datasetService.replaceDatasetFiles(id, files);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/items")
    @Operation(summary = "Get data items", description = "Retrieve all data items for a dataset")
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDataItems(
            @PathVariable Long id) {
        List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> dataItems = 
            datasetService.getDataItemsByDataset(id);
        return ResponseEntity.ok(dataItems);
    }

    @GetMapping("/{id}/files")
    @Operation(
        summary = "Get dataset files", 
        description = "Get all files in dataset. Returns DataItems if created, otherwise scans filesystem. Useful after upload before annotation task starts."
    )
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDatasetFiles(
            @PathVariable Long id) {
        List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> files = 
            datasetService.getDatasetFiles(id);
        return ResponseEntity.ok(files);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete dataset", description = "Soft delete a dataset and all its data items")
    public ResponseEntity<Void> deleteDataset(@PathVariable Long id) {
        datasetService.deleteDataset(id);
        return ResponseEntity.noContent().build();
    }
}
