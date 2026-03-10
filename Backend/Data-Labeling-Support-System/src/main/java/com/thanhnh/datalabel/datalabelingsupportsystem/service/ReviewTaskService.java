package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.ReviewTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.UnauthorizedException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ReviewTaskService {

    private final ReviewTaskRepository reviewTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;

    /**
     * Lấy tất cả task của reviewer hiện tại
     */
    public List<ReviewTaskResponse> getMyTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return tasks.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task của reviewer theo status
     */
    public List<ReviewTaskResponse> getMyTasksByStatus(Long reviewerId, ReviewTaskStatus status) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerIdAndStatus(reviewerId, status);
        return tasks.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task cần làm (ASSIGNED hoặc IN_PROGRESS)
     */
    public List<ReviewTaskResponse> getMyTodoTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return tasks.stream()
                .filter(task -> task.getStatus() == ReviewTaskStatus.ASSIGNED
                        || task.getStatus() == ReviewTaskStatus.IN_PROGRESS)
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task đã hoàn thành (COMPLETED)
     */
    public List<ReviewTaskResponse> getMyCompletedTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerIdAndStatus(
                reviewerId, ReviewTaskStatus.COMPLETED);
        return tasks.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task theo project
     */
    public List<ReviewTaskResponse> getMyTasksByProject(Long reviewerId, Long projectId) {
        List<ReviewTask> allTasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return allTasks.stream()
                .filter(task -> task.getAnnotatorTask().getProject().getId().equals(projectId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy chi tiết task theo ID
     */
    public ReviewTaskResponse getTaskById(Long taskId, Long reviewerId) {
        ReviewTask task = reviewTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Review task not found with id: " + taskId));

        // Kiểm tra quyền truy cập
        if (!task.getReviewer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("You are not authorized to access this task");
        }

        return convertToResponse(task);
    }

    /**
     * Bắt đầu làm review task (chuyển sang IN_PROGRESS)
     */
    public ReviewTaskResponse startTask(Long taskId, Long reviewerId) {
        ReviewTask task = reviewTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Review task not found with id: " + taskId));

        // Kiểm tra quyền
        if (!task.getReviewer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("You are not authorized to modify this task");
        }

        // Chỉ có thể start task ở trạng thái ASSIGNED
        if (task.getStatus() != ReviewTaskStatus.ASSIGNED) {
            throw new IllegalStateException("Can only start tasks with ASSIGNED status");
        }

        task.setStatus(ReviewTaskStatus.IN_PROGRESS);
        reviewTaskRepository.save(task);

        return convertToResponse(task);
    }

    /**
     * Hoàn thành review task (chuyển sang COMPLETED)
     */
    public ReviewTaskResponse completeTask(Long taskId, Long reviewerId) {
        ReviewTask task = reviewTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Review task not found with id: " + taskId));

        // Kiểm tra quyền
        if (!task.getReviewer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("You are not authorized to modify this task");
        }

        // Chỉ có thể complete task ở trạng thái IN_PROGRESS
        if (task.getStatus() != ReviewTaskStatus.IN_PROGRESS) {
            throw new IllegalStateException("Can only complete tasks with IN_PROGRESS status");
        }

        task.setStatus(ReviewTaskStatus.COMPLETED);
        reviewTaskRepository.save(task);

        return convertToResponse(task);
    }

    /**
     * Lấy task sắp đến hạn hoặc quá hạn
     */
    public List<ReviewTaskResponse> getOverdueTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findOverdueTasksByReviewer(reviewerId);
        return tasks.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Chuyển đổi entity sang DTO
     */
    private ReviewTaskResponse convertToResponse(ReviewTask task) {
        Long annotatorId = task.getAnnotatorTask().getAnnotator().getId();
        Long datasetId = task.getAnnotatorTask().getDataset().getId();

        // Đếm số lượng annotations cần review
        Long totalAnnotations = annotationRepository.countByAnnotatorIdAndDatasetId(annotatorId, datasetId);

        // Đếm số annotations đã được review
        Long reviewedAnnotations = reviewRepository.countByReviewerIdAndAnnotationDatasetId(
                task.getReviewer().getId(), datasetId);

        // Đếm theo status
        Long approvedAnnotations = reviewRepository.countByReviewerIdAndStatusAndAnnotationDatasetId(
                task.getReviewer().getId(), ReviewStatus.APPROVED, datasetId);

        Long rejectedAnnotations = reviewRepository.countByReviewerIdAndStatusAndAnnotationDatasetId(
                task.getReviewer().getId(), ReviewStatus.REJECTED, datasetId);

        Long pendingAnnotations = totalAnnotations - reviewedAnnotations;

        double progress = totalAnnotations > 0 ? (reviewedAnnotations * 100.0 / totalAnnotations) : 0.0;
        boolean isOverdue = task.getDueDate() != null && task.getDueDate().isBefore(LocalDateTime.now())
                && (task.getStatus() == ReviewTaskStatus.ASSIGNED
                        || task.getStatus() == ReviewTaskStatus.IN_PROGRESS);

        return ReviewTaskResponse.builder()
                .id(task.getId())
                .annotatorTaskId(task.getAnnotatorTask().getId())
                .projectId(task.getAnnotatorTask().getProject().getId())
                .projectName(task.getAnnotatorTask().getProject().getName())
                .reviewerId(task.getReviewer().getId())
                .reviewerName(task.getReviewer().getFullName())
                .reviewerEmail(task.getReviewer().getEmail())
                .annotatorId(annotatorId)
                .annotatorName(task.getAnnotatorTask().getAnnotator().getFullName())
                .status(task.getStatus().toString())
                .assignedDate(task.getStartDate())
                .dueDate(task.getDueDate())
                .totalAnnotations(totalAnnotations)
                .reviewedAnnotations(reviewedAnnotations)
                .approvedAnnotations(approvedAnnotations)
                .rejectedAnnotations(rejectedAnnotations)
                .pendingAnnotations(pendingAnnotations)
                .progress(progress)
                .isOverdue(isOverdue)
                .build();
    }
}
