package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.LinkDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.ReplaceDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.UnlinkDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.DatasetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/projects/{projectId}/datasets")
@RequiredArgsConstructor
@Tag(name = "Datasets", description = "Dataset management endpoints")
public class DatasetController {

    private final DatasetService datasetService;

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Upload dataset to project", description = "Create a new dataset and upload images to Cloudinary. Supports ZIP files or multiple images. Files are stored on Cloudinary cloud storage.")
    public ResponseEntity<DatasetResponse> createDataset(
            @PathVariable Long projectId,
            @RequestParam @io.swagger.v3.oas.annotations.Parameter(description = "Dataset name") String name,
            @RequestParam(required = false) @io.swagger.v3.oas.annotations.Parameter(description = "Upload files to Cloudinary (ZIP file or multiple images)", content = @io.swagger.v3.oas.annotations.media.Content(mediaType = "multipart/form-data")) List<MultipartFile> files) {

        CreateDatasetRequest request = new CreateDatasetRequest();
        request.setName(name);
        request.setFiles(files);

        DatasetResponse response = datasetService.createDataset(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get datasets by project", description = "Retrieve all datasets for a specific project")
    public ResponseEntity<List<DatasetResponse>> getDatasetsByProject(
            @PathVariable Long projectId) {

        List<DatasetResponse> datasets = datasetService.getDatasetsByProject(projectId);

        return ResponseEntity.ok(datasets);
    }

    @GetMapping("/{datasetId}")
    @Operation(summary = "Get dataset by ID", description = "Retrieve a specific dataset")
    public ResponseEntity<DatasetResponse> getDatasetById(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {

        DatasetResponse dataset = datasetService.getDatasetById(datasetId);

        return ResponseEntity.ok(dataset);
    }

    @GetMapping("/{datasetId}/items")
    @Operation(summary = "Get data items", description = "Retrieve all data items for a dataset")
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDataItems(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {

        List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> dataItems = datasetService
                .getDataItemsByDataset(datasetId);

        return ResponseEntity.ok(dataItems);
    }

    @GetMapping("/{datasetId}/files")
    @Operation(summary = "Get dataset files", description = "Get all files in dataset. Returns DataItems if initialized, otherwise fetches from Cloudinary. Returns Cloudinary CDN URLs. Useful after upload before annotation task starts.")
    public ResponseEntity<List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse>> getDatasetFiles(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {

        List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> files = datasetService
                .getDatasetFiles(datasetId);

        return ResponseEntity.ok(files);
    }

    @PostMapping(value = "/{datasetId}/upload-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Upload files to existing dataset", description = "Upload additional files to Cloudinary for an existing dataset. Supports ZIP files or multiple images.")
    public ResponseEntity<DatasetResponse> uploadFilesToDataset(
            @PathVariable Long projectId,
            @PathVariable Long datasetId,
            @RequestPart(value = "files", required = false) @io.swagger.v3.oas.annotations.Parameter(description = "Upload additional files to Cloudinary (ZIP file or multiple images)", content = @io.swagger.v3.oas.annotations.media.Content(mediaType = "multipart/form-data")) List<MultipartFile> files) {

        DatasetResponse response = datasetService.uploadFilesToDataset(datasetId, files);

        return ResponseEntity.ok(response);
    }

    @PutMapping(value = "/{datasetId}/replace-files", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Replace all dataset files", description = "Replace all existing files with new ones. Old files are deleted from Cloudinary and database. Upload new files (ZIP or multiple images).")
    public ResponseEntity<DatasetResponse> replaceDatasetFiles(
            @PathVariable Long projectId,
            @PathVariable Long datasetId,
            @RequestPart(value = "files") @io.swagger.v3.oas.annotations.Parameter(description = "New files to upload to Cloudinary (ZIP file or multiple images). Old files will be deleted from cloud.", content = @io.swagger.v3.oas.annotations.media.Content(mediaType = "multipart/form-data")) List<MultipartFile> files) {

        DatasetResponse response = datasetService.replaceDatasetFiles(datasetId, files);

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{datasetId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Remove dataset from project", description = "Unlink dataset khỏi project hiện tại và áp dụng lifecycle task theo nghiệp vụ project.")
    public ResponseEntity<Void> deleteDataset(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {

        datasetService.unlinkDatasetFromProject(projectId, datasetId);
        return ResponseEntity.noContent().build();
    }

    // ========== Dataset Lifecycle Management ==========

    @PostMapping("/{datasetId}/link")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Link existing dataset to project", description = "Link an existing dataset (e.g., independent dataset) to this project. Automatically creates annotation tasks for all label schemas in the project.")
    public ResponseEntity<LinkDatasetResponse> linkDatasetToProject(
            @PathVariable Long projectId,
            @PathVariable Long datasetId,
            @RequestParam LocalDateTime endDate) {

        LinkDatasetResponse response = datasetService.linkDatasetToProject(projectId, datasetId, endDate);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/replace")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Replace dataset in project", description = "Replace an old dataset with a new one. If tasks have no annotations, they will be updated. If tasks have annotations, old tasks will be archived and new tasks created to preserve data integrity.")
    public ResponseEntity<ReplaceDatasetResponse> replaceDataset(
            @PathVariable Long projectId,
            @RequestParam @io.swagger.v3.oas.annotations.Parameter(description = "ID of the old dataset to replace") Long oldDatasetId,
            @RequestParam @io.swagger.v3.oas.annotations.Parameter(description = "ID of the new dataset") Long newDatasetId) {

        ReplaceDatasetResponse response = datasetService.replaceDatasetInProject(
                projectId, oldDatasetId, newDatasetId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{datasetId}/unlink")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Unlink dataset from project", description = "Remove the link between a dataset and this project. If tasks have no annotations, they will be deleted. If tasks have annotations, they will be archived to preserve data.")
    public ResponseEntity<UnlinkDatasetResponse> unlinkDatasetFromProject(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {

        UnlinkDatasetResponse response = datasetService.unlinkDatasetFromProject(projectId, datasetId);
        return ResponseEntity.ok(response);
    }
}