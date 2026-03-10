package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.export.ExportJobResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.export.ExportRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ExportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/exports")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Export", description = "Export annotations to various formats (COCO, YOLO, VOC, JSON)")
public class ExportController {

    private final ExportService exportService;

    /**
     * Create export job for a project
     * POST /api/exports/projects/{projectId}
     */
    @PostMapping("/projects/{projectId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    @Operation(
        summary = "Export project annotations",
        description = "Create export job to export annotations in various formats (COCO, YOLO, VOC, JSON). " +
                      "Returns lightweight export with image URLs, not images themselves."
    )
    public ResponseEntity<ApiResponse<ExportJobResponse>> exportProject(
            @PathVariable Long projectId,
            @Valid @RequestBody ExportRequest request,
            @AuthenticationPrincipal User currentUser) {

        ExportJobResponse exportJob = exportService.createExportJob(projectId, request, currentUser);

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Export job created successfully", exportJob));
    }

    /**
     * Get export job by ID
     * GET /api/exports/jobs/{jobId}
     */
    @GetMapping("/jobs/{jobId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    @Operation(
        summary = "Get export job status",
        description = "Get export job details including status and download URL when completed"
    )
    public ResponseEntity<ApiResponse<ExportJobResponse>> getExportJob(
            @PathVariable Long jobId,
            @AuthenticationPrincipal User currentUser) {

        ExportJobResponse exportJob = exportService.getExportJob(jobId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Export job retrieved successfully", exportJob));
    }

    /**
     * Get all export jobs for a project
     * GET /api/exports/projects/{projectId}/jobs
     */
    @GetMapping("/projects/{projectId}/jobs")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    @Operation(
        summary = "Get all export jobs for project",
        description = "Get list of all export jobs for a specific project"
    )
    public ResponseEntity<ApiResponse<List<ExportJobResponse>>> getProjectExportJobs(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        List<ExportJobResponse> exportJobs = exportService.getExportJobsByProject(projectId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Export jobs retrieved successfully", exportJobs));
    }
}
