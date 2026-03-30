package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.AnnotatorProductivityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.AnnotatorQualityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.DashboardSummaryResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.ProductivityTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.QualityOverviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.QualityTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.SlaComplianceResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.SlaTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.TeamProductivityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.TrendPeriod;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ManagerDashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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

    @GetMapping("/annotators/quality")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Annotator quality", description = "Get approval/rejection ratio per annotator")
    public ResponseEntity<ApiResponse<List<AnnotatorQualityResponse>>> getAnnotatorQuality(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        List<AnnotatorQualityResponse> response = managerDashboardService.getAnnotatorQuality(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Annotator quality metrics retrieved successfully", response));
    }

    @GetMapping("/annotators/productivity")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Annotator productivity", description = "Get productivity metrics per annotator")
    public ResponseEntity<ApiResponse<List<AnnotatorProductivityResponse>>> getAnnotatorProductivity(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        List<AnnotatorProductivityResponse> response = managerDashboardService.getAnnotatorProductivity(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Annotator productivity metrics retrieved successfully", response));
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

    @GetMapping("/sla")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "SLA compliance", description = "Get on-time/late SLA metrics for annotator and reviewer tasks")
    public ResponseEntity<ApiResponse<SlaComplianceResponse>> getSlaCompliance(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        SlaComplianceResponse response = managerDashboardService.getSlaCompliance(projectId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("SLA metrics retrieved successfully", response));
    }

    @GetMapping("/trends/quality")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Quality trend", description = "Get quality trend by day/week/month")
    public ResponseEntity<ApiResponse<List<QualityTrendPointResponse>>> getQualityTrend(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser,
            @Parameter(description = "Trend period: DAY, WEEK, MONTH")
            @RequestParam(defaultValue = "DAY") TrendPeriod period,
            @Parameter(description = "Number of periods to return")
            @RequestParam(defaultValue = "30") int range) {
        List<QualityTrendPointResponse> response = managerDashboardService
                .getQualityTrend(projectId, currentUser.getId(), period, range);
        return ResponseEntity.ok(ApiResponse.success("Quality trend retrieved successfully", response));
    }

    @GetMapping("/trends/productivity")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Productivity trend", description = "Get productivity trend by day/week/month")
    public ResponseEntity<ApiResponse<List<ProductivityTrendPointResponse>>> getProductivityTrend(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser,
            @Parameter(description = "Trend period: DAY, WEEK, MONTH")
            @RequestParam(defaultValue = "DAY") TrendPeriod period,
            @Parameter(description = "Number of periods to return")
            @RequestParam(defaultValue = "30") int range) {
        List<ProductivityTrendPointResponse> response = managerDashboardService
                .getProductivityTrend(projectId, currentUser.getId(), period, range);
        return ResponseEntity.ok(ApiResponse.success("Productivity trend retrieved successfully", response));
    }

    @GetMapping("/trends/sla")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "SLA trend", description = "Get SLA trend by day/week/month")
    public ResponseEntity<ApiResponse<List<SlaTrendPointResponse>>> getSlaTrend(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser,
            @Parameter(description = "Trend period: DAY, WEEK, MONTH")
            @RequestParam(defaultValue = "DAY") TrendPeriod period,
            @Parameter(description = "Number of periods to return")
            @RequestParam(defaultValue = "30") int range) {
        List<SlaTrendPointResponse> response = managerDashboardService
                .getSlaTrend(projectId, currentUser.getId(), period, range);
        return ResponseEntity.ok(ApiResponse.success("SLA trend retrieved successfully", response));
    }
}
