package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotationTaskService;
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
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Annotation Task", description = "Annotation task management APIs")
public class AnnotationTaskController {

    private final AnnotationTaskService annotationTaskService;

    @GetMapping("/{taskId}")
    @Operation(summary = "Get task by ID", description = "Get details of a specific annotation task")
    public ResponseEntity<ApiResponse<TaskResponse>> getTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        TaskResponse response = annotationTaskService.getTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Task retrieved successfully", response));
    }

    @GetMapping("/projects/{projectId}")
    @Operation(summary = "Get tasks by project (paginated)", description = "Get all annotation tasks for a specific project with pagination")
    public ResponseEntity<ApiResponse<PageResponse<TaskResponse>>> getTasksByProjectPaginated(
            @PathVariable Long projectId,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "ASC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<TaskResponse> tasks = annotationTaskService.getTasksByProject(projectId, currentUser.getId(),
                pageable);

        return ResponseEntity.ok(ApiResponse.success("Tasks retrieved successfully", tasks));
    }

    @GetMapping("/datasets/{datasetId}")
    @Operation(summary = "Get tasks by dataset (paginated)", description = "Get all annotation tasks for a specific dataset with pagination")
    public ResponseEntity<ApiResponse<PageResponse<TaskResponse>>> getTasksByDatasetPaginated(
            @PathVariable Long datasetId,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "ASC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<TaskResponse> tasks = annotationTaskService.getTasksByDataset(datasetId, currentUser.getId(),
                pageable);

        return ResponseEntity.ok(ApiResponse.success("Tasks retrieved successfully", tasks));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Get tasks by status (paginated)", description = "Get all annotation tasks with a specific status with pagination")
    public ResponseEntity<ApiResponse<PageResponse<TaskResponse>>> getTasksByStatusPaginated(
            @PathVariable TaskStatus status,
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "ASC") String sortDir,
            @AuthenticationPrincipal User currentUser) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<TaskResponse> tasks = annotationTaskService.getTasksByStatus(status, currentUser.getId(),
                pageable);

        return ResponseEntity.ok(ApiResponse.success("Tasks retrieved successfully", tasks));
    }

    @PutMapping("/{taskId}")
    @Operation(summary = "Update task", description = "Update an existing annotation task")
    public ResponseEntity<ApiResponse<TaskResponse>> updateTask(
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskRequest request,
            @AuthenticationPrincipal User currentUser) {

        TaskResponse response = annotationTaskService.updateTask(taskId, request, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Task updated successfully", response));
    }

    @GetMapping("/annotator/{annotatorId}")
    @Operation(summary = "Get tasks by annotator", description = "Get all annotation tasks for a specific annotator")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getTasksByAnnotator(
            @PathVariable Long annotatorId) {

        List<TaskResponse> tasks = annotationTaskService.getTasksByAnnotatorId(annotatorId);

        return ResponseEntity.ok(ApiResponse.success("Tasks retrieved successfully", tasks));
    }

    @GetMapping("/reviewer/{reviewerId}")
    @Operation(summary = "Get tasks by reviewer", description = "Get all annotation tasks for a specific reviewer")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getTasksByReviewer(
            @PathVariable Long reviewerId) {

        List<TaskResponse> tasks = annotationTaskService.getTasksByReviewerId(reviewerId);

        return ResponseEntity.ok(ApiResponse.success("Tasks retrieved successfully", tasks));
    }

    @GetMapping("/annotator/{annotatorId}/deleted")
    @Operation(summary = "Get deleted tasks by annotator", description = "Get all deleted annotation tasks for a specific annotator")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getDeletedTasksByAnnotator(
            @PathVariable Long annotatorId) {

        List<TaskResponse> tasks = annotationTaskService.getDeletedTasksByAnnotatorId(annotatorId);

        return ResponseEntity.ok(ApiResponse.success("Deleted tasks retrieved successfully", tasks));
    }

    @GetMapping("/reviewer/{reviewerId}/deleted")
    @Operation(summary = "Get deleted tasks by reviewer", description = "Get all deleted annotation tasks for a specific reviewer")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getDeletedTasksByReviewer(
            @PathVariable Long reviewerId) {

        List<TaskResponse> tasks = annotationTaskService.getDeletedTasksByReviewerId(reviewerId);

        return ResponseEntity.ok(ApiResponse.success("Deleted tasks retrieved successfully", tasks));
    }

    @DeleteMapping("/{taskId}")
    @Operation(summary = "Delete task", description = "Delete an annotation task (only if it has no annotations)")
    public ResponseEntity<ApiResponse<Void>> deleteTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        annotationTaskService.deleteTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Task deleted successfully", null));
    }

    @GetMapping
    @Operation(summary = "Get all tasks (paginated)", description = "Get all annotation tasks with pagination")
    public ResponseEntity<ApiResponse<PageResponse<TaskResponse>>> getAllTasksPaginated(
            @Parameter(description = "Page number (0-indexed)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort by field") @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)") @RequestParam(defaultValue = "DESC") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("DESC") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<TaskResponse> tasks = annotationTaskService.getAllTasks(pageable);

        return ResponseEntity.ok(ApiResponse.success("All tasks retrieved successfully", tasks));
    }
}
