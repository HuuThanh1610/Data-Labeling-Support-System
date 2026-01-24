package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.DatasetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/projects/{projectId}/datasets")
@RequiredArgsConstructor
@Tag(name = "Datasets", description = "Dataset management endpoints")
public class DatasetController {
    private final DatasetService datasetService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Upload dataset to project", description = "Create a new dataset and upload data items")
    public ResponseEntity<DatasetResponse> createDataset(
            @PathVariable Long projectId,
            @Valid @ModelAttribute CreateDatasetRequest request) {
        DatasetResponse response = datasetService.createDataset(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get datasets by project", description = "Retrieve all datasets for a specific project")
    public ResponseEntity<List<DatasetResponse>> getDatasetsByProject(@PathVariable Long projectId) {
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
        List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> dataItems = 
            datasetService.getDataItemsByDataset(datasetId);
        return ResponseEntity.ok(dataItems);
    }

    @DeleteMapping("/{datasetId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete dataset", description = "Soft delete a dataset and all its data items")
    public ResponseEntity<Void> deleteDataset(
            @PathVariable Long projectId,
            @PathVariable Long datasetId) {
        datasetService.deleteDataset(datasetId);
        return ResponseEntity.noContent().build();
    }
}
