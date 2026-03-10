package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.AnnotatorTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotatorTaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
    @Operation(summary = "Lấy task cần làm", description = "Lấy các task đang ở trạng thái ASSIGNED hoặc IN_PROGRESS")
    public ResponseEntity<ApiResponse<List<AnnotatorTaskResponse>>> getMyTodoTasks(
            @AuthenticationPrincipal User currentUser) {

        List<AnnotatorTaskResponse> tasks = annotatorTaskService.getMyTodoTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task cần làm thành công", tasks));
    }

    @GetMapping("/my-tasks/completed")
    @Operation(summary = "Lấy task đã hoàn thành", description = "Lấy các task đã nộp (SUBMITTED)")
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
    @Operation(summary = "Nộp task", description = "Chuyển task từ IN_PROGRESS sang SUBMITTED")
    public ResponseEntity<ApiResponse<AnnotatorTaskResponse>> submitTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        AnnotatorTaskResponse task = annotatorTaskService.submitTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Nộp task thành công", task));
    }
}
