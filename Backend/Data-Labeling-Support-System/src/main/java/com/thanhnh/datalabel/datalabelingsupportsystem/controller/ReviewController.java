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

