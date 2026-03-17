package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.AnnotatorTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotatorTaskService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/annotator-tasks")
@RequiredArgsConstructor
@Tag(name = "Annotator Task", description = "API quản lý task của annotator")
public class AnnotatorTaskController {

    private final AnnotatorTaskService annotatorTaskService;

    @GetMapping("/my-tasks")
    @Operation(summary = "Lấy tất cả task của tôi", description = "Lấy danh sách tất cả các task được giao cho annotator hiện tại")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyTasks(
            @AuthenticationPrincipal User currentUser,
            @Parameter(description = "Lọc theo status (optional)") @RequestParam(required = false) AnnotatorTaskStatus status) {

        List<AnnotatorTaskResponse> tasks;

        if (status != null) {
            tasks = annotatorTaskService.getMyTasksByStatus(currentUser.getId(), status);
        } else {
            tasks = annotatorTaskService.getMyTasks(currentUser.getId());
        }

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task thành công", tasks));
    }

    @GetMapping("/my-tasks/todo")
        @Operation(summary = "Lấy task cần làm", description = "Lấy các task đang ở trạng thái ASSIGNED, IN_PROGRESS hoặc REWORK_REQUIRED")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyTodoTasks(
            @AuthenticationPrincipal User currentUser) {

        List<AnnotatorTaskResponse> tasks = annotatorTaskService.getMyTodoTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task cần làm thành công", tasks));
    }

    @GetMapping("/my-tasks/completed")
        @Operation(summary = "Lấy task đã hoàn thành", description = "Lấy các task đã nộp (SUBMITTED, RELABEL_SUBMITTED)")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyCompletedTasks(
            @AuthenticationPrincipal User currentUser) {

        List<AnnotatorTaskResponse> tasks = annotatorTaskService.getMyCompletedTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task đã hoàn thành thành công", tasks));
    }

    @GetMapping("/my-tasks/overdue")
    @Operation(summary = "Lấy task quá hạn", description = "Lấy các task đã quá deadline nhưng chưa hoàn thành")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyOverdueTasks(
            @AuthenticationPrincipal User currentUser) {

        List<AnnotatorTaskResponse> tasks = annotatorTaskService.getOverdueTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task quá hạn thành công", tasks));
    }

    @GetMapping("/my-tasks/project/{projectId}")
    @Operation(summary = "Lấy task theo project", description = "Lấy tất cả task trong một project cụ thể")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyTasksByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        List<AnnotatorTaskResponse> tasks = annotatorTaskService.getMyTasksByProject(
                currentUser.getId(), projectId);

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task theo project thành công", tasks));
    }

    @GetMapping("/{taskId}")
    @Operation(summary = "Lấy chi tiết task", description = "Lấy thông tin chi tiết của một task cụ thể")
    public ResponseEntity<ApiResponse<AnnotatorTaskResponse>> getTaskById(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        AnnotatorTaskResponse task = annotatorTaskService.getTaskById(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy thông tin task thành công", task));
    }

    @PutMapping("/{taskId}/start")
    @Operation(summary = "Bắt đầu làm task", description = "Chuyển task từ ASSIGNED sang IN_PROGRESS")
    public ResponseEntity<ApiResponse<AnnotatorTaskResponse>> startTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        AnnotatorTaskResponse task = annotatorTaskService.startTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Bắt đầu task thành công", task));
    }

    @PutMapping("/{taskId}/submit")
        @Operation(summary = "Nộp task", description = "Chuyển task từ IN_PROGRESS sang SUBMITTED, hoặc từ REWORK_REQUIRED sang RELABEL_SUBMITTED")
    public ResponseEntity<ApiResponse<AnnotatorTaskResponse>> submitTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        AnnotatorTaskResponse task = annotatorTaskService.submitTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Nộp task thành công", task));
    }

    @GetMapping("/{taskId}/rejected-annotations")
    @Operation(summary = "Lấy annotation bị reject cần đánh nhãn lại",
            description = "Lấy danh sách các annotation bị reject trong task có status REWORK_REQUIRED để annotator thực hiện đánh nhãn lại")
    public ResponseEntity<ApiResponse<List<AnnotationResponse>>> getRejectedAnnotationsForRework(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        List<AnnotationResponse> annotations = annotatorTaskService.getRejectedAnnotationsForRework(
                taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách annotation bị reject thành công", annotations));
    }
}
