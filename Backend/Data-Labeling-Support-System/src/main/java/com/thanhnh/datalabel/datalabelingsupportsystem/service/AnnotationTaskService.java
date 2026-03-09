package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.task.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnnotationTaskService {

    private final AnnotationTaskRepository annotationTaskRepository;
    private final ProjectRepository projectRepository;
    private final DatasetRepository datasetRepository;
    private final LabelSchemaRepository labelSchemaRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final DataItemRepository dataItemRepository;
    private final AnnotationRepository annotationRepository;
    private final DatasetService datasetService;

    /**
     * Create a new annotation task
     */
    @Transactional
    public TaskResponse createTask(CreateTaskRequest request, Long userId) {
        // Verify project exists and user has access
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + request.getProjectId()));

        verifyProjectAccess(request.getProjectId(), userId);

        // Verify dataset exists and belongs to project
        Dataset dataset = datasetRepository.findById(request.getDatasetId())
                .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + request.getDatasetId()));

        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(request.getProjectId()))) {
            throw new IllegalArgumentException("Dataset does not belong to this project");
        }

        // Verify label schema exists and belongs to project
        LabelSchema labelSchema = labelSchemaRepository.findById(request.getLabelSchemaId())
                .orElseThrow(
                        () -> new IllegalArgumentException("Label schema not found: " + request.getLabelSchemaId()));

        if (!labelSchema.getProject().getId().equals(request.getProjectId())) {
            throw new IllegalArgumentException("Label schema does not belong to this project");
        }

        // Initialize DataItems from files if not already created
        // This is when we create DataItems for the first time (when annotation work
        // starts)
        datasetService.initializeDataItemsFromFiles(request.getDatasetId());

        // Create task
        AnnotationTask task = new AnnotationTask();
        task.setProject(project);
        task.setDataset(dataset);
        task.setLabelSchema(labelSchema);
        task.setStatus(request.getStatus() != null ? request.getStatus() : TaskStatus.ASSIGNED);
        task.setDueDate(request.getDueDate());

        task = annotationTaskRepository.save(task);

        return mapToTaskResponse(task);
    }

    /**
     * Get task by ID
     */
    @Transactional(readOnly = true)
    public TaskResponse getTask(Long taskId, Long userId) {
        AnnotationTask task = annotationTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        verifyProjectAccess(task.getProject().getId(), userId);

        return mapToTaskResponse(task);
    }

    /**
     * Get all tasks for a project
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByProject(Long projectId, Long userId) {
        verifyProjectAccess(projectId, userId);

        List<AnnotationTask> tasks = annotationTaskRepository.findByProjectId(projectId);

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get all tasks for a project (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> getTasksByProject(Long projectId, Long userId, Pageable pageable) {
        // Get all tasks first
        List<TaskResponse> allTasks = getTasksByProject(projectId, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allTasks.size());

        List<TaskResponse> pageContent = allTasks.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allTasks.size());
    }

    /**
     * Get tasks by dataset
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByDataset(Long datasetId, Long userId) {
        // Verify dataset exists
        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + datasetId));

        List<AnnotationTask> tasks = annotationTaskRepository.findByDatasetId(datasetId);

        // Verify user has access to at least one project that uses this dataset
        if (!tasks.isEmpty()) {
            verifyProjectAccess(tasks.get(0).getProject().getId(), userId);
        }

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get tasks by dataset (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> getTasksByDataset(Long datasetId, Long userId, Pageable pageable) {
        // Get all tasks first
        List<TaskResponse> allTasks = getTasksByDataset(datasetId, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allTasks.size());

        List<TaskResponse> pageContent = allTasks.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allTasks.size());
    }

    /**
     * Get tasks by status
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByStatus(TaskStatus status, Long userId) {
        List<AnnotationTask> tasks = annotationTaskRepository.findByStatus(status);

        // Filter by projects user has access to
        return tasks.stream()
                .filter(task -> hasProjectAccess(task.getProject().getId(), userId))
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get tasks by status (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> getTasksByStatus(TaskStatus status, Long userId, Pageable pageable) {
        // Get all tasks first
        List<TaskResponse> allTasks = getTasksByStatus(status, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allTasks.size());

        List<TaskResponse> pageContent = allTasks.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allTasks.size());
    }

    /**
     * Get tasks by annotator ID
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByAnnotatorId(Long annotatorId) {
        List<AnnotationTask> tasks = annotationTaskRepository.findByAnnotatorId(annotatorId);

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get tasks by reviewer ID
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByReviewerId(Long reviewerId) {
        List<AnnotationTask> tasks = annotationTaskRepository.findByReviewerId(reviewerId);

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get deleted tasks by annotator ID
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getDeletedTasksByAnnotatorId(Long annotatorId) {
        List<AnnotationTask> tasks = annotationTaskRepository.findDeletedByAnnotatorId(annotatorId);

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get deleted tasks by reviewer ID
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getDeletedTasksByReviewerId(Long reviewerId) {
        List<AnnotationTask> tasks = annotationTaskRepository.findDeletedByReviewerId(reviewerId);

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Update task
     */
    @Transactional
    public TaskResponse updateTask(Long taskId, UpdateTaskRequest request, Long userId) {
        AnnotationTask task = annotationTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        verifyProjectAccess(task.getProject().getId(), userId);

        // Update fields if provided
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
        }

        if (request.getDueDate() != null) {
            task.setDueDate(request.getDueDate());
        }

        task = annotationTaskRepository.save(task);

        return mapToTaskResponse(task);
    }

    /**
     * Delete task
     */
    @Transactional
    public void deleteTask(Long taskId, Long userId) {
        AnnotationTask task = annotationTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        verifyProjectAccess(task.getProject().getId(), userId);

        // Check if task has annotations
        List<Annotation> annotations = annotationRepository.findByTaskId(taskId);
        if (!annotations.isEmpty()) {
            throw new IllegalArgumentException(
                    "Cannot delete task that has annotations. Found " + annotations.size() + " annotations.");
        }

        annotationTaskRepository.delete(task);
    }

    // Helper methods

    private void verifyProjectAccess(Long projectId, Long userId) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new IllegalArgumentException("You are not a member of this project"));

        if (!member.getIsActive()) {
            throw new IllegalArgumentException("Your membership in this project is not active");
        }
    }

    private boolean hasProjectAccess(Long projectId, Long userId) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .map(member -> member.getIsActive())
                .orElse(false);
    }

    private TaskResponse mapToTaskResponse(AnnotationTask task) {
        // Calculate progress
        List<DataItem> dataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(task.getDataset().getId());
        long totalDataItems = dataItems.size();

        long annotatedItems = dataItems.stream()
                .filter(dataItem -> !annotationRepository.findByDataItemId(dataItem.getId()).isEmpty())
                .count();

        double progress = totalDataItems > 0 ? (double) annotatedItems / totalDataItems * 100 : 0;

        return TaskResponse.builder()
                .id(task.getId())
                .projectId(task.getProject().getId())
                .projectName(task.getProject().getName())
                .datasetId(task.getDataset().getId())
                .datasetName(task.getDataset().getName())
                .labelSchemaId(task.getLabelSchema().getId())
                .labelSchemaName(task.getLabelSchema().getSchemaName())
                .status(task.getStatus())
                .dueDate(task.getDueDate())
                .totalDataItems(totalDataItems)
                .annotatedItems(annotatedItems)
                .progress(Math.round(progress * 100.0) / 100.0)
                .build();
    }

    /**
     * Get all annotation tasks
     */
    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks() {
        List<AnnotationTask> tasks = annotationTaskRepository.findAll();

        return tasks.stream()
                .map(this::mapToTaskResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get all annotation tasks (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> getAllTasks(Pageable pageable) {
        // Get all tasks first
        List<TaskResponse> allTasks = getAllTasks();

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allTasks.size());

        List<TaskResponse> pageContent = allTasks.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allTasks.size());
    }
}
