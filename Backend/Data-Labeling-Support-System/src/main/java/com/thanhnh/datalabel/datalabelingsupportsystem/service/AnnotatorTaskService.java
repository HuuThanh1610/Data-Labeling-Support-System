package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.hibernate.grammars.hql.HqlParser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.AnnotatorTaskResponse;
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
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AnnotatorTaskService {

    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final DataItemRepository dataItemRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final NotificationService notificationService;

    /**
     * Lấy tất cả task của annotator hiện tại
     */
    public List<AnnotatorTaskResponse> getMyTasks(Long annotatorId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorId(annotatorId);
        return tasks.stream()
                .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task của annotator theo status
     */
    public List<AnnotatorTaskResponse> getMyTasksByStatus(Long annotatorId, AnnotatorTaskStatus status) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorIdAndStatus(annotatorId, status);
        return tasks.stream()
                .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task cần làm (ASSIGNED hoặc IN_PROGRESS)
     */
    public List<AnnotatorTaskResponse> getMyTodoTasks(Long annotatorId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorId(annotatorId);
        return tasks.stream()
            .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
                .filter(task -> task.getStatus() == AnnotatorTaskStatus.ASSIGNED
                        || task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS
                        || task.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED)
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task đã hoàn thành (SUBMITTED)
     */
    public List<AnnotatorTaskResponse> getMyCompletedTasks(Long annotatorId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorId(annotatorId);
        return tasks.stream()
            .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
            .filter(task -> task.getStatus() == AnnotatorTaskStatus.SUBMITTED
                || task.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED)
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task theo project
     */
    public List<AnnotatorTaskResponse> getMyTasksByProject(Long annotatorId, Long projectId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorIdAndProjectId(annotatorId, projectId);
        return tasks.stream()
                .filter(task -> isActiveAnnotatorMember(projectId, annotatorId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy chi tiết task theo ID
     */
    public AnnotatorTaskResponse getTaskById(Long taskId, Long annotatorId) {
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        // Kiểm tra quyền truy cập
        if (!task.getAnnotator().getId().equals(annotatorId)) {
            throw new UnauthorizedException("You are not authorized to access this task");
        }
        if (!isActiveAnnotatorMember(task.getProject().getId(), annotatorId)) {
            throw new UnauthorizedException("You are not an active annotator in this project");
        }

        return convertToResponse(task);
    }

    /**
     * Bắt đầu làm task (chuyển sang IN_PROGRESS)
     */
    public AnnotatorTaskResponse startTask(Long taskId, Long annotatorId) {
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        // Kiểm tra quyền
        if (!task.getAnnotator().getId().equals(annotatorId)) {
            throw new UnauthorizedException("You are not authorized to modify this task");
        }
        if (!isActiveAnnotatorMember(task.getProject().getId(), annotatorId)) {
            throw new UnauthorizedException("You are not an active annotator in this project");
        }

        // Chỉ có thể start task ở trạng thái ASSIGNED
        if (task.getStatus() != AnnotatorTaskStatus.ASSIGNED) {
            throw new IllegalStateException("Can only start tasks with ASSIGNED status");
        }

        task.setStatus(AnnotatorTaskStatus.IN_PROGRESS);
        annotatorTaskRepository.save(task);

        return convertToResponse(task);
    }

    /**
     * Nộp task (chuyển sang SUBMITTED)
     */
    public AnnotatorTaskResponse submitTask(Long taskId, Long annotatorId) {
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        // Kiểm tra quyền
        if (!task.getAnnotator().getId().equals(annotatorId)) {
            throw new UnauthorizedException("You are not authorized to modify this task");
        }
        if (!isActiveAnnotatorMember(task.getProject().getId(), annotatorId)) {
            throw new UnauthorizedException("You are not an active annotator in this project");
        }

        // Chỉ có thể submit task ở trạng thái IN_PROGRESS hoặc REWORK_REQUIRED
        if (task.getStatus() != AnnotatorTaskStatus.IN_PROGRESS
                && task.getStatus() != AnnotatorTaskStatus.REWORK_REQUIRED) {
            throw new IllegalStateException("Can only submit tasks with IN_PROGRESS or REWORK_REQUIRED status");
        }

        AnnotatorTaskStatus targetStatus = task.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED
            ? AnnotatorTaskStatus.RELABEL_SUBMITTED
            : AnnotatorTaskStatus.SUBMITTED;
        task.setStatus(targetStatus);
        task.setCompletedAt(LocalDateTime.now());
        annotatorTaskRepository.save(task);

        // Mark all active review tasks as pending review when annotator submits.
        List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
        for (ReviewTask reviewTask : reviewTasks) {
            if (reviewTask.getStatus() == ReviewTaskStatus.ARCHIVED
                    || reviewTask.getStatus() == ReviewTaskStatus.DELETED) {
                continue;
            }
            if (reviewTask.getStatus() != ReviewTaskStatus.PENDING_REVIEW) {
                reviewTask.setStatus(ReviewTaskStatus.PENDING_REVIEW);
                reviewTaskRepository.save(reviewTask);
            }
        }

        notificationService.notifyProjectTaskRefresh(task.getProject().getId(), "ANNOTATOR_TASK_SUBMITTED");

        return convertToResponse(task);
    }

    /**
     * Lấy danh sách annotation bị reject trong task có status REWORK_REQUIRED
     */
    public List<AnnotationResponse> getRejectedAnnotationsForRework(Long taskId, Long annotatorId) {
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        if (!task.getAnnotator().getId().equals(annotatorId)) {
            throw new UnauthorizedException("You are not authorized to access this task");
        }
        if (!isActiveAnnotatorMember(task.getProject().getId(), annotatorId)) {
            throw new UnauthorizedException("You are not an active annotator in this project");
        }
        if (task.getStatus() != AnnotatorTaskStatus.REWORK_REQUIRED) {
            throw new IllegalStateException("Task must be in REWORK_REQUIRED status to get rejected annotations");
        }

        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskId(taskId);
        return annotations.stream()
                .filter(annotation -> {
                    List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
                    return reviews.stream()
                            .max(Comparator.comparing(Review::getReviewedAt))
                            .map(r -> r.getStatus() == ReviewStatus.REJECTED)
                            .orElse(false);
                })
                .map(this::convertToAnnotationResponse)
                .collect(Collectors.toList());
    }

    private AnnotationResponse convertToAnnotationResponse(Annotation annotation) {
        List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
        Optional<Review> latestReview = reviews.stream()
                .max(Comparator.comparing(Review::getReviewedAt));

        return AnnotationResponse.builder()
                .id(annotation.getId())
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .createdAt(annotation.getCreatedAt())
                .reviewStatus(latestReview.map(r -> r.getStatus().toString()).orElse("NOT_REVIEWED"))
                .reviewComment(latestReview.map(Review::getComment).orElse(null))
                .build();
    }

    /**
     * Lấy task sắp đến hạn hoặc quá hạn
     */
    public List<AnnotatorTaskResponse> getOverdueTasks(Long annotatorId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findOverdueTasksByAnnotator(annotatorId);
        return tasks.stream()
                .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private boolean isActiveAnnotatorMember(Long projectId, Long annotatorId) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, annotatorId)
                .map(member -> Boolean.TRUE.equals(member.getIsActive()) && member.getProjectRole() == ProjectRole.ANNOTATOR)
                .orElse(false);
    }

    /**
     * Chuyển đổi entity sang DTO
     */
    private AnnotatorTaskResponse convertToResponse(AnnotatorTask task) {
        // Đếm số lượng data items
        Long totalItems = dataItemRepository.countByDatasetIdAndIsDeletedFalse(task.getDataset().getId());
        Long completedItems = annotationRepository.countByAnnotatorTaskId(task.getId());
        Long normalizedCompletedItems = Math.min(completedItems, totalItems);
        Long pendingItems = Math.max(0L, totalItems - normalizedCompletedItems);

        double progress = totalItems > 0 ? (normalizedCompletedItems * 100.0 / totalItems) : 0.0;
        boolean isOverdue = task.getDueDate() != null && task.getDueDate().isBefore(LocalDateTime.now())
                && (task.getStatus() == AnnotatorTaskStatus.ASSIGNED
                || task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS
                || task.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED);

        return AnnotatorTaskResponse.builder()
                .id(task.getId())
                .projectId(task.getProject().getId())
                .projectName(task.getProject().getName())
                .datasetId(task.getDataset().getId())
                .datasetName(task.getDataset().getName())
                .annotatorId(task.getAnnotator().getId())
                .annotatorName(task.getAnnotator().getFullName())
                .annotatorEmail(task.getAnnotator().getEmail())
                .status(task.getStatus().toString())
                .assignedDate(task.getStartDate())
                .dueDate(task.getDueDate())
                .totalItems(totalItems)
                .completedItems(normalizedCompletedItems)
                .pendingItems(pendingItems)
                .progress(progress)
                .isOverdue(isOverdue)
                .build();
    }
}
