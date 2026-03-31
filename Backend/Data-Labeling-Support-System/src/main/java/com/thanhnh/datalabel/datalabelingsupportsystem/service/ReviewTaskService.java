package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.ReviewTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.UnauthorizedException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class ReviewTaskService {

    private final ReviewTaskRepository reviewTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final NotificationService notificationService;

    /**
     * Lấy tất cả task của reviewer hiện tại
     */
    public List<ReviewTaskResponse> getMyTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return tasks.stream()
                .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task của reviewer theo status
     */
    public List<ReviewTaskResponse> getMyTasksByStatus(Long reviewerId, ReviewTaskStatus status) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerIdAndStatus(reviewerId, status);
        return tasks.stream()
                .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task cần làm ngay bởi reviewer (PENDING_REVIEW hoặc IN_PROGRESS).
     */
    public List<ReviewTaskResponse> getMyTodoTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return tasks.stream()
            .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
                .filter(task -> task.getStatus() == ReviewTaskStatus.PENDING_REVIEW
                        || task.getStatus() == ReviewTaskStatus.IN_PROGRESS)
                .filter(task -> task.getAnnotatorTask().getStatus() == AnnotatorTaskStatus.SUBMITTED)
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
            .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

        /**
         * Lấy task ở trạng thái chờ:
         * - PENDING_REVIEW: chờ reviewer bắt đầu review
         * - WAITING_RELABEL_RESULT: reviewer đã request re-label và đang chờ annotator submit lại
         */
        public List<ReviewTaskResponse> getMySubmittedAnnotatorTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findByReviewerId(reviewerId);
        return tasks.stream()
            .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
            .filter(task ->
                task.getStatus() == ReviewTaskStatus.WAITING_RELABEL_RESULT
                    || ((task.getStatus() == ReviewTaskStatus.PENDING_REVIEW
                            || task.getStatus() == ReviewTaskStatus.IN_PROGRESS
                            || task.getStatus() == ReviewTaskStatus.ASSIGNED)
                        && task.getAnnotatorTask().getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED))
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
                .filter(task -> isActiveReviewerMember(projectId, reviewerId))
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
        if (!isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId)) {
            throw new UnauthorizedException("You are not an active reviewer in this project");
        }

        return convertToResponse(task);
    }

    /**
     * Lấy danh sách annotations theo review task để reviewer thực hiện review
     */
    public List<AnnotationResponse> getAnnotationsForReviewTask(Long taskId, Long reviewerId) {
        ReviewTask task = reviewTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Review task not found with id: " + taskId));

        if (!task.getReviewer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("You are not authorized to access annotations of this task");
        }
        if (!isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId)) {
            throw new UnauthorizedException("You are not an active reviewer in this project");
        }

        AnnotatorTaskStatus annotatorTaskStatus = task.getAnnotatorTask().getStatus();
        if (annotatorTaskStatus != AnnotatorTaskStatus.SUBMITTED
            && annotatorTaskStatus != AnnotatorTaskStatus.RELABEL_SUBMITTED) {
            throw new IllegalStateException(
                "Can only review annotations when annotator task is SUBMITTED or RELABEL_SUBMITTED");
        }

        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskId(task.getAnnotatorTask().getId());

        return annotations.stream()
            .map(annotation -> convertToAnnotationResponse(annotation, task))
                .collect(Collectors.toList());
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
        if (!isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId)) {
            throw new UnauthorizedException("You are not an active reviewer in this project");
        }

        // Chỉ có thể start task ở trạng thái PENDING_REVIEW (backward-compatible với ASSIGNED).
        if (task.getStatus() != ReviewTaskStatus.PENDING_REVIEW
                && task.getStatus() != ReviewTaskStatus.ASSIGNED) {
            throw new IllegalStateException("Can only start tasks with PENDING_REVIEW status");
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
        if (!isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId)) {
            throw new UnauthorizedException("You are not an active reviewer in this project");
        }

        // Chỉ có thể complete task ở trạng thái IN_PROGRESS
        if (task.getStatus() != ReviewTaskStatus.IN_PROGRESS) {
            throw new IllegalStateException("Can only complete tasks with IN_PROGRESS status");
        }

        task.setStatus(ReviewTaskStatus.COMPLETED);
        task.setCompletedAt(LocalDateTime.now());
        reviewTaskRepository.save(task);

        return convertToResponse(task);
    }

    /**
     * Reviewer explicitly requests relabel from UI.
     * This endpoint is intentionally separated from completeTask so the UI can choose
     * whether to trigger re-label or just complete review.
     */
    public ReviewTaskResponse requestReLabel(Long taskId, Long reviewerId) {
        ReviewTask task = reviewTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Review task not found with id: " + taskId));

        if (!task.getReviewer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("You are not authorized to modify this task");
        }
        if (!isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId)) {
            throw new UnauthorizedException("You are not an active reviewer in this project");
        }

        if (task.getStatus() != ReviewTaskStatus.IN_PROGRESS) {
            throw new IllegalStateException("Can only request relabel when review task is IN_PROGRESS");
        }

        AnnotatorTask annotatorTask = task.getAnnotatorTask();
        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskId(annotatorTask.getId());
        boolean hasRejected = annotations.stream().anyMatch(annotation -> {
            List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
            return reviews.stream()
                .filter(r -> r.getReviewTask() != null && r.getReviewTask().getId().equals(task.getId()))
                    .max(Comparator.comparing(Review::getReviewedAt))
                    .map(r -> r.getStatus() == ReviewStatus.REJECTED)
                    .orElse(false);
        });

        if (!hasRejected) {
            throw new IllegalStateException("Cannot request relabel because no rejected annotation exists");
        }

        annotatorTask.setStatus(AnnotatorTaskStatus.REWORK_REQUIRED);
        annotatorTaskRepository.save(annotatorTask);

        task.setStatus(ReviewTaskStatus.WAITING_RELABEL_RESULT);
        reviewTaskRepository.save(task);

        notificationService.notifyProjectTaskRefresh(annotatorTask.getProject().getId(), "RELABEL_REQUESTED");

        return convertToResponse(task);
    }

    /**
     * Lấy task sắp đến hạn hoặc quá hạn
     */
    public List<ReviewTaskResponse> getOverdueTasks(Long reviewerId) {
        List<ReviewTask> tasks = reviewTaskRepository.findOverdueTasksByReviewer(reviewerId);
        return tasks.stream()
                .filter(task -> isActiveReviewerMember(task.getAnnotatorTask().getProject().getId(), reviewerId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private boolean isActiveReviewerMember(Long projectId, Long reviewerId) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, reviewerId)
                .map(member -> Boolean.TRUE.equals(member.getIsActive()) && member.getProjectRole() == ProjectRole.REVIEWER)
                .orElse(false);
    }

    /**
     * Chuyển đổi entity sang DTO
     */
    private ReviewTaskResponse convertToResponse(ReviewTask task) {
        Long annotatorId = task.getAnnotatorTask().getAnnotator().getId();
        List<Annotation> taskAnnotations = annotationRepository.findByAnnotatorTaskId(task.getAnnotatorTask().getId());

        Long totalAnnotations = (long) taskAnnotations.size();
        Long reviewedAnnotations = 0L;
        Long approvedAnnotations = 0L;
        Long rejectedAnnotations = 0L;

        for (Annotation annotation : taskAnnotations) {
            Optional<Review> latestReviewInTask = reviewRepository.findByAnnotationId(annotation.getId()).stream()
                    .filter(review -> review.getReviewTask() != null
                            && review.getReviewTask().getId().equals(task.getId()))
                    .filter(review -> review.getReviewer() != null
                            && review.getReviewer().getId().equals(task.getReviewer().getId()))
                    .max(Comparator.comparing(Review::getReviewedAt));

            if (latestReviewInTask.isEmpty()) {
                continue;
            }

            reviewedAnnotations += 1;
            ReviewStatus latestStatus = latestReviewInTask.get().getStatus();
            if (latestStatus == ReviewStatus.APPROVED) {
                approvedAnnotations += 1;
            } else if (latestStatus == ReviewStatus.REJECTED) {
                rejectedAnnotations += 1;
            }
        }

        Long pendingAnnotations = Math.max(0L, totalAnnotations - reviewedAnnotations);

        double progress = totalAnnotations > 0 ? (reviewedAnnotations * 100.0 / totalAnnotations) : 0.0;
        boolean isOverdue = task.getDueDate() != null && task.getDueDate().isBefore(LocalDateTime.now())
            && (task.getStatus() == ReviewTaskStatus.PENDING_REVIEW
                || task.getStatus() == ReviewTaskStatus.ASSIGNED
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
                .annotatorTaskStatus(task.getAnnotatorTask().getStatus().toString())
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

        private AnnotationResponse convertToAnnotationResponse(Annotation annotation, ReviewTask reviewTask) {
        List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
        Optional<Review> latestReview = reviews.stream()
            .filter(review -> review.getReviewTask() != null
                && review.getReviewTask().getId().equals(reviewTask.getId()))
            .filter(review -> review.getReviewer() != null
                && review.getReviewer().getId().equals(reviewTask.getReviewer().getId()))
            .max(Comparator.comparing(Review::getReviewedAt));

        return AnnotationResponse.builder()
                .id(annotation.getId())
            .reviewId(latestReview.map(Review::getId).orElse(null))
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .createdAt(annotation.getCreatedAt())
                .reviewStatus(latestReview.map(review -> review.getStatus().toString()).orElse("NOT_REVIEWED"))
                .reviewComment(latestReview.map(Review::getComment).orElse(null))
                .build();
    }
}
