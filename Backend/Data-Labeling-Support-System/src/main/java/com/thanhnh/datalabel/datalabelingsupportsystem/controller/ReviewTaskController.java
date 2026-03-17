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
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.ReviewTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ReviewTaskService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/review-tasks")
@RequiredArgsConstructor
@Tag(name = "Review Task", description = "API quản lý task của reviewer")
public class ReviewTaskController {

    private final ReviewTaskService reviewTaskService;

    @GetMapping("/my-tasks")
    @Operation(summary = "Lấy tất cả task của tôi", description = "Lấy danh sách tất cả các review task được giao cho reviewer hiện tại")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyTasks(
            @AuthenticationPrincipal User currentUser,
            @Parameter(description = "Lọc theo status (optional)") @RequestParam(required = false) ReviewTaskStatus status) {

        List<ReviewTaskResponse> tasks;

        if (status != null) {
            tasks = reviewTaskService.getMyTasksByStatus(currentUser.getId(), status);
        } else {
            tasks = reviewTaskService.getMyTasks(currentUser.getId());
        }

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách review task thành công", tasks));
    }

    @GetMapping("/my-tasks/todo")
        @Operation(summary = "Lấy task cần làm", description = "Lấy các review task cần reviewer thao tác ngay: PENDING_REVIEW hoặc IN_PROGRESS")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyTodoTasks(
            @AuthenticationPrincipal User currentUser) {

        List<ReviewTaskResponse> tasks = reviewTaskService.getMyTodoTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task cần làm thành công", tasks));
    }

    @GetMapping("/my-tasks/completed")
    @Operation(summary = "Lấy task đã hoàn thành", description = "Lấy các review task đã hoàn thành (COMPLETED)")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyCompletedTasks(
            @AuthenticationPrincipal User currentUser) {

        List<ReviewTaskResponse> tasks = reviewTaskService.getMyCompletedTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task đã hoàn thành thành công", tasks));
    }

    @GetMapping("/my-tasks/waiting-review")
        @Operation(summary = "Lấy task chờ", description = "Lấy các review task ở trạng thái PENDING_REVIEW hoặc WAITING_RELABEL_RESULT")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyWaitingReviewTasks(
            @AuthenticationPrincipal User currentUser) {

        List<ReviewTaskResponse> tasks = reviewTaskService.getMySubmittedAnnotatorTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task chờ review thành công", tasks));
    }

    @GetMapping("/my-tasks/overdue")
    @Operation(summary = "Lấy task quá hạn", description = "Lấy các review task đã quá deadline nhưng chưa hoàn thành")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyOverdueTasks(
            @AuthenticationPrincipal User currentUser) {

        List<ReviewTaskResponse> tasks = reviewTaskService.getOverdueTasks(currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task quá hạn thành công", tasks));
    }

    @GetMapping("/my-tasks/project/{projectId}")
    @Operation(summary = "Lấy task theo project", description = "Lấy tất cả review task trong một project cụ thể")
    public ResponseEntity<ApiResponse<List<ReviewTaskResponse>>> getMyTasksByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {

        List<ReviewTaskResponse> tasks = reviewTaskService.getMyTasksByProject(
                currentUser.getId(), projectId);

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy danh sách task theo project thành công", tasks));
    }

    @GetMapping("/{taskId}")
    @Operation(summary = "Lấy chi tiết task", description = "Lấy thông tin chi tiết của một review task cụ thể")
    public ResponseEntity<ApiResponse<ReviewTaskResponse>> getTaskById(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        ReviewTaskResponse task = reviewTaskService.getTaskById(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Lấy thông tin task thành công", task));
    }

        @GetMapping("/{taskId}/annotations")
        @Operation(summary = "Lấy annotations theo review task", description = "Lấy danh sách annotation trong annotator task thuộc review task để reviewer thực hiện review")
        public ResponseEntity<ApiResponse<List<AnnotationResponse>>> getAnnotationsByReviewTaskId(
                        @PathVariable Long taskId,
                        @AuthenticationPrincipal User currentUser) {

                List<AnnotationResponse> annotations = reviewTaskService.getAnnotationsForReviewTask(taskId, currentUser.getId());

                return ResponseEntity.ok(ApiResponse.success(
                                "Lấy danh sách annotation theo review task thành công", annotations));
        }

    @PutMapping("/{taskId}/start")
        @Operation(summary = "Bắt đầu làm review task", description = "Chuyển review task từ PENDING_REVIEW sang IN_PROGRESS")
    public ResponseEntity<ApiResponse<ReviewTaskResponse>> startTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        ReviewTaskResponse task = reviewTaskService.startTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Bắt đầu review task thành công", task));
    }

    @PutMapping("/{taskId}/complete")
    @Operation(summary = "Hoàn thành review task", description = "Chuyển review task từ IN_PROGRESS sang COMPLETED")
    public ResponseEntity<ApiResponse<ReviewTaskResponse>> completeTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        ReviewTaskResponse task = reviewTaskService.completeTask(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Hoàn thành review task thành công", task));
    }

    @PutMapping("/{taskId}/request-relabel")
    @Operation(summary = "Yêu cầu re-label", description = "Reviewer đang review (IN_PROGRESS) chủ động yêu cầu annotator re-label, review task sẽ sang WAITING_RELABEL_RESULT")
    public ResponseEntity<ApiResponse<ReviewTaskResponse>> requestReLabel(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {

        ReviewTaskResponse task = reviewTaskService.requestReLabel(taskId, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success(
                "Đã yêu cầu re-label thành công", task));
    }
}
