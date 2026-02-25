package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@Tag(name = "Review", description = "Review management APIs")
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/projects/{projectId}/pending")
    @Operation(summary = "Get pending annotations for review (paginated)", description = "Get list of annotations waiting for review in a project with pagination")
    public ResponseEntity<ApiResponse<PageResponse<PendingAnnotationResponse>>> getPendingAnnotationsPaginated(
            @PathVariable Long projectId,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "annotatedAt") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<PendingAnnotationResponse> pendingAnnotations = reviewService.getPendingAnnotations(
                projectId, currentUser.getId(), pageable);

        return ResponseEntity.ok(ApiResponse.success("Pending annotations retrieved successfully", pendingAnnotations));
    }

    @GetMapping("/projects/{projectId}/pending/all")
    @Operation(summary = "Get all pending annotations (no pagination)", description = "Get complete list of annotations waiting for review - use paginated version for large datasets")
    public ResponseEntity<ApiResponse<List<PendingAnnotationResponse>>> getPendingAnnotationsAll(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        List<PendingAnnotationResponse> pendingAnnotations = reviewService.getPendingAnnotations(
                projectId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Pending annotations retrieved successfully", pendingAnnotations));
    }

    @GetMapping("/pending/all")
    @Operation(summary = "Get all pending annotations (paginated)", description = "Get all annotations waiting for review across all projects with pagination")
    public ResponseEntity<ApiResponse<PageResponse<PendingAnnotationResponse>>> getAllPendingAnnotationsPaginated(
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "annotatedAt") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<PendingAnnotationResponse> pendingAnnotations = reviewService.getAllPendingAnnotations(
                currentUser.getId(), pageable);

        return ResponseEntity
                .ok(ApiResponse.success("All pending annotations retrieved successfully", pendingAnnotations));
    }

    @GetMapping("/pending/all/complete")
    @Operation(summary = "Get all pending annotations (no pagination)", description = "Get complete list of pending annotations across all projects - use paginated version for large datasets")
    public ResponseEntity<ApiResponse<List<PendingAnnotationResponse>>> getAllPendingAnnotationsComplete(
            @AuthenticationPrincipal User currentUser) {

        List<PendingAnnotationResponse> pendingAnnotations = reviewService.getAllPendingAnnotations(
                currentUser.getId());

        return ResponseEntity
                .ok(ApiResponse.success("All pending annotations retrieved successfully", pendingAnnotations));
    }

    @PostMapping
    @Operation(summary = "Submit review", description = "Submit a review decision (approve/reject/need fix) for an annotation")
    public ResponseEntity<ApiResponse<ReviewResponse>> submitReview(
            @Valid @RequestBody ReviewRequest request,
            @AuthenticationPrincipal User currentUser) {

        ReviewResponse response = reviewService.submitReview(request, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Review submitted successfully", response));
    }

    @GetMapping("/annotations/{annotationId}/history")
    @Operation(summary = "Get review history (paginated)", description = "Get all reviews for a specific annotation with pagination")
    public ResponseEntity<ApiResponse<PageResponse<ReviewResponse>>> getReviewHistoryPaginated(
            @PathVariable Long annotationId,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "reviewedAt") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<ReviewResponse> history = reviewService.getReviewHistory(
                annotationId, currentUser.getId(), pageable);

        return ResponseEntity.ok(ApiResponse.success("Review history retrieved successfully", history));
    }

    @GetMapping("/annotations/{annotationId}/history/all")
    @Operation(summary = "Get all review history (no pagination)", description = "Get complete review history for a specific annotation")
    public ResponseEntity<ApiResponse<List<ReviewResponse>>> getReviewHistoryAll(
            @PathVariable Long annotationId,
            @AuthenticationPrincipal User currentUser) {

        List<ReviewResponse> history = reviewService.getReviewHistory(
                annotationId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Review history retrieved successfully", history));
    }

    @GetMapping("/projects/{projectId}/my-reviews")
    @Operation(summary = "Get my reviews (paginated)", description = "Get all reviews submitted by the current user in a project with pagination")
    public ResponseEntity<ApiResponse<PageResponse<ReviewResponse>>> getMyReviewsPaginated(
            @PathVariable Long projectId,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "reviewedAt") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<ReviewResponse> reviews = reviewService.getMyReviews(
                projectId, currentUser.getId(), pageable);

        return ResponseEntity.ok(ApiResponse.success("Reviews retrieved successfully", reviews));
    }

    @GetMapping("/projects/{projectId}/my-reviews/all")
    @Operation(summary = "Get all my reviews (no pagination)", description = "Get complete list of reviews submitted by the current user - use paginated version for large datasets")
    public ResponseEntity<ApiResponse<List<ReviewResponse>>> getMyReviewsAll(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        List<ReviewResponse> reviews = reviewService.getMyReviews(
                projectId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Reviews retrieved successfully", reviews));
    }

    @GetMapping("/projects/{projectId}/stats")
    @Operation(summary = "Get review statistics", description = "Get review progress statistics for a project")
    public ResponseEntity<ApiResponse<ReviewStatsResponse>> getReviewStats(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        ReviewStatsResponse stats = reviewService.getReviewStats(
                projectId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Review statistics retrieved successfully", stats));
    }

    @PutMapping("/{reviewId}")
    @Operation(summary = "Update review", description = "Update an existing review")
    public ResponseEntity<ApiResponse<ReviewResponse>> updateReview(
            @PathVariable Long reviewId,
            @Valid @RequestBody ReviewRequest request,
            @AuthenticationPrincipal User currentUser) {

        ReviewResponse response = reviewService.updateReview(
                reviewId, request, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Review updated successfully", response));
    }
}
