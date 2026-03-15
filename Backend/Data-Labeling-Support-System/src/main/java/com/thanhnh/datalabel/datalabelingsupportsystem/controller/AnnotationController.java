package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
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
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationToFixResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.DataItemResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.SaveAnnotationRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/annotations")
@RequiredArgsConstructor
@Tag(name = "Annotation", description = "Annotation management APIs")
public class AnnotationController {

        private final AnnotationService annotationService;

        @GetMapping("/projects/{projectId}/datasets/{datasetId}/items")
        @Operation(summary = "Get data items to annotate (paginated)", description = "Get list of data items for annotation in a specific project and dataset with pagination")
        public ResponseEntity<ApiResponse<PageResponse<DataItemResponse>>> getDataItemsToAnnotatePaginated(
                        @PathVariable Long projectId,
                        @PathVariable Long datasetId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "ASC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<DataItemResponse> items = annotationService.getDataItemsToAnnotate(
                                projectId, datasetId, currentUser.getId(), pageable);

                return ResponseEntity.ok(ApiResponse.success("Data items retrieved successfully", items));
        }

        @PostMapping("/projects/{projectId}")
        @Operation(summary = "Save annotation", description = "Create or update an annotation for a data item")
        public ResponseEntity<ApiResponse<AnnotationResponse>> saveAnnotation(
                        @PathVariable Long projectId,
                        @Valid @RequestBody SaveAnnotationRequest request,
                        @AuthenticationPrincipal User currentUser) {

                AnnotationResponse response = annotationService.saveAnnotation(
                                projectId, request, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotation saved successfully", response));
        }

        @PutMapping("/projects/{projectId}/{annotationId}")
        @Operation(summary = "Update annotation", description = "Update an existing annotation for rework flow")
        public ResponseEntity<ApiResponse<AnnotationResponse>> updateAnnotation(
                        @PathVariable Long projectId,
                        @PathVariable Long annotationId,
                        @Valid @RequestBody SaveAnnotationRequest request,
                        @AuthenticationPrincipal User currentUser) {

                AnnotationResponse response = annotationService.updateAnnotation(
                                projectId, annotationId, request, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotation updated successfully", response));
        }

        @GetMapping("/{annotationId}")
        @Operation(summary = "Get annotation by ID", description = "Get details of a specific annotation")
        public ResponseEntity<ApiResponse<AnnotationResponse>> getAnnotation(
                        @PathVariable Long annotationId,
                        @AuthenticationPrincipal User currentUser) {

                AnnotationResponse response = annotationService.getAnnotation(
                                annotationId, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotation retrieved successfully", response));
        }

        @GetMapping("/projects/{projectId}/my-annotations")
        @Operation(summary = "Get my annotations (paginated)", description = "Get annotations created by the current user in a project with pagination")
        public ResponseEntity<ApiResponse<PageResponse<AnnotationResponse>>> getMyAnnotationsPaginated(
                        @PathVariable Long projectId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "createdAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<AnnotationResponse> annotations = annotationService.getMyAnnotations(
                                projectId, currentUser.getId(), pageable);

                return ResponseEntity.ok(ApiResponse.success("Annotations retrieved successfully", annotations));
        }

        @GetMapping("/projects/{projectId}/stats")
        @Operation(summary = "Get annotation statistics", description = "Get annotation progress statistics for a project")
        public ResponseEntity<ApiResponse<AnnotationStatsResponse>> getAnnotationStats(
                        @PathVariable Long projectId,
                        @AuthenticationPrincipal User currentUser) {

                AnnotationStatsResponse stats = annotationService.getAnnotationStats(
                                projectId, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotation statistics retrieved successfully", stats));
        }

        @DeleteMapping("/{annotationId}")
        @Operation(summary = "Delete annotation", description = "Delete an annotation (only if not reviewed)")
        public ResponseEntity<ApiResponse<Void>> deleteAnnotation(
                        @PathVariable Long annotationId,
                        @AuthenticationPrincipal User currentUser) {

                annotationService.deleteAnnotation(annotationId, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotation deleted successfully", null));
        }

        @GetMapping("/to-fix")
        @Operation(summary = "Get annotations to fix", description = "Get all annotations that have been rejected or need fix for the current annotator")
        public ResponseEntity<ApiResponse<List<AnnotationToFixResponse>>> getAnnotationsToFix(
                        @AuthenticationPrincipal User currentUser) {
                List<AnnotationToFixResponse> annotations = annotationService.getAnnotationsToFix(
                                currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success("Annotations to fix retrieved successfully", annotations));
        }

        @GetMapping("/projects/{projectId}/to-fix")
        @Operation(summary = "Get annotations to fix for a project", description = "Get annotations that have been rejected or need fix for the current annotator in a specific project")
        public ResponseEntity<ApiResponse<List<AnnotationToFixResponse>>> getAnnotationsToFixByProject(
                        @PathVariable Long projectId,
                        @AuthenticationPrincipal User currentUser) {
                List<AnnotationToFixResponse> annotations = annotationService.getAnnotationsToFixByProject(
                                currentUser.getId(), projectId);

                return ResponseEntity
                                .ok(ApiResponse.success("Annotations to fix retrieved successfully", annotations));
        }

        @GetMapping("/projects/{projectId}/approved")
        @Operation(summary = "Get approved annotations", description = "Get all annotations that have been approved for the current annotator in a project")
        public ResponseEntity<ApiResponse<PageResponse<AnnotationResponse>>> getApprovedAnnotations(
                        @PathVariable Long projectId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "createdAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<AnnotationResponse> annotations = annotationService.getApprovedAnnotations(
                                projectId, currentUser.getId(), pageable);

                return ResponseEntity
                                .ok(ApiResponse.success("Approved annotations retrieved successfully", annotations));
        }

        @GetMapping("/tasks/{taskId}/data-items")
        @Operation(summary = "Get data items for task", description = "Get all data items that need to be annotated in a specific task")
        public ResponseEntity<ApiResponse<PageResponse<DataItemResponse>>> getDataItemsForTask(
                        @PathVariable Long taskId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "ASC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<DataItemResponse> items = annotationService.getDataItemsForTask(
                                taskId, currentUser.getId(), pageable);

                return ResponseEntity.ok(ApiResponse.success("Data items retrieved successfully", items));
        }

        @GetMapping("/tasks/{taskId}/my-annotations")
        @Operation(summary = "Get annotations for task", description = "Get all annotations created by current user in a specific task")
        public ResponseEntity<ApiResponse<PageResponse<AnnotationResponse>>> getAnnotationsForTask(
                        @PathVariable Long taskId,
                        @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort by field") @RequestParam(defaultValue = "createdAt") String sortBy,
                        @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir,
                        @AuthenticationPrincipal User currentUser) {

                Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending()
                                : Sort.by(sortBy).ascending();
                Pageable pageable = PageRequest.of(page, size, sort);

                PageResponse<AnnotationResponse> annotations = annotationService.getAnnotationsForTask(
                                taskId, currentUser.getId(), pageable);

                return ResponseEntity.ok(ApiResponse.success("Annotations retrieved successfully", annotations));
        }
}
