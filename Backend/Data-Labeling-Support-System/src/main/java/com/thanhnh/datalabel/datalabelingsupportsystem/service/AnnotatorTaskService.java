package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.AnnotatorTaskResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.UnauthorizedException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AnnotatorTaskService {

    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ProjectMemberRepository projectMemberRepository;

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
                        || task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS)
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Lấy task đã hoàn thành (SUBMITTED)
     */
    public List<AnnotatorTaskResponse> getMyCompletedTasks(Long annotatorId) {
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByAnnotatorIdAndStatus(
                annotatorId, AnnotatorTaskStatus.SUBMITTED);
        return tasks.stream()
            .filter(task -> isActiveAnnotatorMember(task.getProject().getId(), annotatorId))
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

        // Chỉ có thể submit task ở trạng thái IN_PROGRESS
        if (task.getStatus() != AnnotatorTaskStatus.IN_PROGRESS) {
            throw new IllegalStateException("Can only submit tasks with IN_PROGRESS status");
        }

        task.setStatus(AnnotatorTaskStatus.SUBMITTED);
        annotatorTaskRepository.save(task);

        return convertToResponse(task);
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
        Long totalItems = annotationRepository.countByDatasetId(task.getDataset().getId());
        Long completedItems = annotationRepository.countByAnnotatorIdAndDatasetId(
                task.getAnnotator().getId(), task.getDataset().getId());
        Long pendingItems = totalItems - completedItems;

        double progress = totalItems > 0 ? (completedItems * 100.0 / totalItems) : 0.0;
        boolean isOverdue = task.getDueDate() != null && task.getDueDate().isBefore(LocalDateTime.now())
                && (task.getStatus() == AnnotatorTaskStatus.ASSIGNED
                        || task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS);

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
                .completedItems(completedItems)
                .pendingItems(pendingItems)
                .progress(progress)
                .isOverdue(isOverdue)
                .build();
    }
}
