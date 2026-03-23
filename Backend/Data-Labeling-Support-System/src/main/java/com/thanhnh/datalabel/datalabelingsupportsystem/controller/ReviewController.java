package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.PendingAnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ResubmittedAnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ErrorTypeService;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ReviewService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
@Tag(name = "Review", description = "Review management APIs")
public class ReviewController {

        private final ReviewService reviewService;
        private final ErrorTypeService errorTypeService;

        @GetMapping("/projects/{projectId}/pending")
        @Operation(summary = "Get pending annotations for review (paginated)", description = "Get list of annotations waiting for review in a project with pagination")
        public ResponseEntity<ApiResponse<PageResponse<PendingAnnotationResponse>>> getPendingAnnotationsPaginated(
                        @PathVariable Long projectId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "annotatedAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<PendingAnnotationResponse> pendingAnnotations = reviewService.getPendingAnnotations(
                                projectId, currentUser.getId(), pageable);

                return ResponseEntity.ok(
                                ApiResponse.success("Pending annotations retrieved successfully", pendingAnnotations));
        }

        @GetMapping("/pending/all")
        @Operation(summary = "Get all pending annotations (paginated)", description = "Get all annotations waiting for review across all projects with pagination")
        public ResponseEntity<ApiResponse<PageResponse<PendingAnnotationResponse>>> getAllPendingAnnotationsPaginated(
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "annotatedAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<PendingAnnotationResponse> pendingAnnotations = reviewService.getAllPendingAnnotations(
                                currentUser.getId(), pageable);

                return ResponseEntity
                                .ok(ApiResponse.success("All pending annotations retrieved successfully",
                                                pendingAnnotations));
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

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<ReviewResponse> history = reviewService.getReviewHistory(
                                annotationId, currentUser.getId(), pageable);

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

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<ReviewResponse> reviews = reviewService.getMyReviews(
                                projectId, currentUser.getId(), pageable);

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

        @GetMapping("/projects/{projectId}/error-stats")
        @Operation(summary = "Get error statistics by project", description = "Get error type statistics for a specific project")
        public ResponseEntity<ApiResponse<List<ErrorStatsResponse>>> getProjectErrorStats(
                        @PathVariable Long projectId,
                        @AuthenticationPrincipal User currentUser) {

                List<ErrorStatsResponse> stats = errorTypeService.getErrorStatsByProject(projectId);

                return ResponseEntity.ok(ApiResponse.success("Project error statistics retrieved successfully", stats));
        }

        @GetMapping("/annotators/{annotatorId}/error-stats")
        @Operation(summary = "Get error statistics by annotator", description = "Get common errors made by a specific annotator")
        public ResponseEntity<ApiResponse<List<ErrorStatsResponse>>> getAnnotatorErrorStats(
                        @PathVariable Long annotatorId,
                        @AuthenticationPrincipal User currentUser) {

                List<ErrorStatsResponse> stats = errorTypeService.getErrorStatsByAnnotator(annotatorId);

                return ResponseEntity
                                .ok(ApiResponse.success("Annotator error statistics retrieved successfully", stats));
        }

        @GetMapping("/resubmitted")
        @Operation(summary = "Get resubmitted annotations", description = "Get all annotations that were rejected/need fix by current reviewer and may have been resubmitted")
        public ResponseEntity<ApiResponse<List<ResubmittedAnnotationResponse>>> getResubmittedAnnotations(
                        @AuthenticationPrincipal User currentUser) {

                List<ResubmittedAnnotationResponse> annotations = reviewService.getResubmittedAnnotations(
                                currentUser.getId());

                return ResponseEntity
                                .ok(ApiResponse.success("Resubmitted annotations retrieved successfully", annotations));
        }

        @GetMapping("/projects/{projectId}/resubmitted")
        @Operation(summary = "Get resubmitted annotations by project", description = "Get annotations that were rejected/need fix by current reviewer in a specific project")
        public ResponseEntity<ApiResponse<List<ResubmittedAnnotationResponse>>> getResubmittedAnnotationsByProject(
                        @PathVariable Long projectId,
                        @AuthenticationPrincipal User currentUser) {

                List<ResubmittedAnnotationResponse> annotations = reviewService.getResubmittedAnnotationsByProject(
                                currentUser.getId(), projectId);

                return ResponseEntity.ok(
                                ApiResponse.success("Resubmitted annotations retrieved successfully", annotations));
        }

        @GetMapping("/projects/{projectId}/approved")
        @Operation(summary = "Get approved reviews", description = "Get all reviews with APPROVED status by current reviewer in a project")
        public ResponseEntity<ApiResponse<PageResponse<ReviewResponse>>> getApprovedReviews(
                        @PathVariable Long projectId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "reviewedAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<ReviewResponse> reviews = reviewService.getApprovedReviews(
                                projectId, currentUser.getId(), pageable);

                return ResponseEntity.ok(ApiResponse.success("Approved reviews retrieved successfully", reviews));
        }
}
