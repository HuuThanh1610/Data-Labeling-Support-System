package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorTypeRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorTypeResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ErrorTypeService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/error-types")
@RequiredArgsConstructor
@Tag(name = "Error Type", description = "Error type management APIs")
public class ErrorTypeController {

    private final ErrorTypeService errorTypeService;

    @GetMapping
    @Operation(summary = "Get all error types", description = "Get list of all predefined error types")
    public ResponseEntity<ApiResponse<List<ErrorTypeResponse>>> getAllErrorTypes() {
        List<ErrorTypeResponse> errorTypes = errorTypeService.getAllErrorTypes();
        return ResponseEntity.ok(ApiResponse.success("Error types retrieved successfully", errorTypes));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get error type by ID", description = "Get details of a specific error type")
    public ResponseEntity<ApiResponse<ErrorTypeResponse>> getErrorTypeById(@PathVariable Long id) {
        ErrorTypeResponse errorType = errorTypeService.getErrorTypeById(id);
        return ResponseEntity.ok(ApiResponse.success("Error type retrieved successfully", errorType));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create error type", description = "Create a new error type (Admin/Manager only)")
    public ResponseEntity<ApiResponse<ErrorTypeResponse>> createErrorType(
            @Valid @RequestBody ErrorTypeRequest request,
            @AuthenticationPrincipal User currentUser) {
        ErrorTypeResponse created = errorTypeService.createErrorType(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Error type created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Update error type", description = "Update an existing error type (Admin/Manager only)")
    public ResponseEntity<ApiResponse<ErrorTypeResponse>> updateErrorType(
            @PathVariable Long id,
            @Valid @RequestBody ErrorTypeRequest request,
            @AuthenticationPrincipal User currentUser) {
        ErrorTypeResponse updated = errorTypeService.updateErrorType(id, request);
        return ResponseEntity.ok(ApiResponse.success("Error type updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete error type", description = "Delete an error type (Admin/Manager only)")
    public ResponseEntity<ApiResponse<Void>> deleteErrorType(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser) {
        errorTypeService.deleteErrorType(id);
        return ResponseEntity.ok(ApiResponse.success("Error type deleted successfully", null));
    }

    @GetMapping("/projects/{projectId}/stats")
    @Operation(summary = "Get error statistics by project", description = "Get error type statistics for a specific project")
    public ResponseEntity<ApiResponse<List<ErrorStatsResponse>>> getErrorStatsByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        List<ErrorStatsResponse> stats = errorTypeService.getErrorStatsByProject(projectId);
        return ResponseEntity.ok(ApiResponse.success("Error statistics retrieved successfully", stats));
    }

    @GetMapping("/annotators/{annotatorId}/stats")
    @Operation(summary = "Get error statistics by annotator", description = "Get common errors made by a specific annotator")
    public ResponseEntity<ApiResponse<List<ErrorStatsResponse>>> getErrorStatsByAnnotator(
            @PathVariable Long annotatorId,
            @AuthenticationPrincipal User currentUser) {
        List<ErrorStatsResponse> stats = errorTypeService.getErrorStatsByAnnotator(annotatorId);
        return ResponseEntity.ok(ApiResponse.success("Annotator error statistics retrieved successfully", stats));
    }
}
