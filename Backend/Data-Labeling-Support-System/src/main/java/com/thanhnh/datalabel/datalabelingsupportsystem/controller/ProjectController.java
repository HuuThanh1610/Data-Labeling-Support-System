package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CreateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.UpdateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationOverviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationSubmitRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationSubmitResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ProjectDashboardService;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ProjectFinalizationService;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/projects")
@RequiredArgsConstructor
@Tag(name = "Projects", description = "Project management endpoints")
public class ProjectController {
    private final ProjectService projectService;
    private final ProjectFinalizationService projectFinalizationService;
    private final ProjectDashboardService projectDashboardService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create a new project", description = "Create a new project (Manager role required)")
    public ResponseEntity<ProjectResponse> createProject(@Valid @RequestBody CreateProjectRequest request) {
        ProjectResponse response = projectService.createProject(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get all projects", description = "Retrieve all active projects")
    public ResponseEntity<List<ProjectResponse>> getAllProjects() {
        List<ProjectResponse> projects = projectService.getAllProjects();
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{projectId}")
    @Operation(summary = "Get project by ID", description = "Retrieve a project by its ID")
    public ResponseEntity<ProjectResponse> getProjectById(@PathVariable Long projectId) {
        ProjectResponse project = projectService.getProjectById(projectId);
        return ResponseEntity.ok(project);
    }

    @GetMapping("/manager/{managerId}")
    @Operation(summary = "Get projects by manager", description = "Retrieve all projects managed by a specific user")
    public ResponseEntity<List<ProjectResponse>> getProjectsByManager(@PathVariable Long managerId) {
        List<ProjectResponse> projects = projectService.getProjectsByManager(managerId);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/annotator/{annotatorId}")
    @Operation(summary = "Get projects by annotator", description = "Retrieve all projects where user is an annotator")
    public ResponseEntity<List<ProjectResponse>> getProjectsByAnnotator(@PathVariable Long annotatorId) {
        List<ProjectResponse> projects = projectService.getProjectsByAnnotator(annotatorId);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/reviewer/{reviewerId}")
    @Operation(summary = "Get projects by reviewer", description = "Retrieve all projects where user is a reviewer")
    public ResponseEntity<List<ProjectResponse>> getProjectsByReviewer(@PathVariable Long reviewerId) {
        List<ProjectResponse> projects = projectService.getProjectsByReviewer(reviewerId);
        return ResponseEntity.ok(projects);
    }

    @PutMapping("/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Update a project", description = "Update an existing project (Manager role required)")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long projectId,
            @Valid @RequestBody UpdateProjectRequest request) {
        ProjectResponse response = projectService.updateProject(projectId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete a project", description = "Soft delete a project (Manager role required)")
    public ResponseEntity<Void> deleteProject(@PathVariable Long projectId) {
        projectService.deleteProject(projectId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{projectId}/finalization/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get project finalization overview", description = "Return approved annotation options for manager consensus finalization")
    public ResponseEntity<ProjectFinalizationOverviewResponse> getProjectFinalizationOverview(
            @PathVariable Long projectId) {
        ProjectFinalizationOverviewResponse response = projectFinalizationService.getFinalizationOverview(projectId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{projectId}/finalization/submit")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Submit project finalization", description = "Save final consensus for all project data items and archive project")
    public ResponseEntity<ProjectFinalizationSubmitResponse> submitProjectFinalization(
            @PathVariable Long projectId,
            @Valid @RequestBody ProjectFinalizationSubmitRequest request) {
        ProjectFinalizationSubmitResponse response = projectFinalizationService.submitFinalization(projectId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{projectId}/dashboard/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get project dashboard summary", description = "Compatibility endpoint for manager dashboard summary")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProjectDashboardSummary(
            @PathVariable Long projectId) {
        Map<String, Object> response = projectDashboardService.getSummary(projectId);
        return ResponseEntity.ok(ApiResponse.success("Project dashboard summary retrieved successfully", response));
    }

    @GetMapping("/{projectId}/dashboard/quality-overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get project dashboard quality overview", description = "Compatibility endpoint for manager dashboard quality metrics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProjectDashboardQualityOverview(
            @PathVariable Long projectId) {
        Map<String, Object> response = projectDashboardService.getQualityOverview(projectId);
        return ResponseEntity.ok(ApiResponse.success("Project quality overview retrieved successfully", response));
    }

    @GetMapping("/{projectId}/dashboard/team/productivity")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Get project dashboard team productivity", description = "Compatibility endpoint for manager dashboard team productivity")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProjectDashboardTeamProductivity(
            @PathVariable Long projectId) {
        Map<String, Object> response = projectDashboardService.getTeamProductivity(projectId);
        return ResponseEntity.ok(ApiResponse.success("Project team productivity retrieved successfully", response));
    }
}
