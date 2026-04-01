package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.DashboardSummaryResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.QualityOverviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.TeamProductivityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ManagerDashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/projects/{projectId}/dashboard")
@RequiredArgsConstructor
@Tag(name = "Project Dashboard", description = "Manager dashboard monitoring APIs")
public class ProjectDashboardController {

    private final ManagerDashboardService managerDashboardService;

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Dashboard summary", description = "Get overview of quality, productivity and SLA")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getDashboardSummary(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        DashboardSummaryResponse response = managerDashboardService.getDashboardSummary(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Dashboard summary retrieved successfully", response));
    }

    @GetMapping("/quality-overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Quality overview", description = "Get project-level quality metrics")
    public ResponseEntity<ApiResponse<QualityOverviewResponse>> getQualityOverview(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        QualityOverviewResponse response = managerDashboardService.getQualityOverview(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Quality overview retrieved successfully", response));
    }

    @GetMapping("/team/productivity")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Team productivity", description = "Get aggregated team productivity metrics")
    public ResponseEntity<ApiResponse<TeamProductivityResponse>> getTeamProductivity(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        TeamProductivityResponse response = managerDashboardService.getTeamProductivity(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Team productivity metrics retrieved successfully", response));
    }
}
