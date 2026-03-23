package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.AnnotationToFixResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.DataItemResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.NewLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.SaveAnnotationRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.UpdateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AnnotationService {

    private final AnnotationRepository annotationRepository;
    private final DataItemRepository dataItemRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ReviewRepository reviewRepository;
    private final ProjectRepository projectRepository;
    private final DatasetRepository datasetRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final UserRepository userRepository;
    private final LabelRepository labelRepository;

    /**
     * Get list of data items to annotate for a specific project and dataset (with
     * pagination)
     */
    @Transactional(readOnly = true)
    public PageResponse<DataItemResponse> getDataItemsToAnnotate(Long projectId, Long datasetId, Long userId,
            Pageable pageable) {
        // Verify user is an annotator in the project
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        // Verify dataset belongs to project
        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + datasetId));

        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new IllegalArgumentException("Dataset does not belong to this project");
        }

        // Get data items with pagination
        Page<DataItem> dataItemsPage = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId, pageable);

        // Map to response with annotation status
        List<DataItemResponse> responses = dataItemsPage.getContent().stream()
                .map(dataItem -> {
                    Optional<Annotation> existingAnnotation = annotationRepository
                            .findByDataItemId(dataItem.getId())
                            .stream()
                            .filter(a -> a.getAnnotator().getId().equals(userId))
                            .findFirst();

                    return DataItemResponse.builder()
                            .id(dataItem.getId())
                            .datasetId(dataItem.getDataset().getId())
                            .fileName(dataItem.getFileName())
                            .fileUrl(dataItem.getFileUrl())
                            .metadata(dataItem.getMetadata())
                            .hasAnnotation(existingAnnotation.isPresent())
                            .existingAnnotationId(existingAnnotation.map(Annotation::getId).orElse(null))
                            .build();
                })
                .collect(Collectors.toList());

        Page<DataItemResponse> responsePage = new PageImpl<>(responses, pageable, dataItemsPage.getTotalElements());
        return PageResponse.of(responsePage);
    }

    /**
     * Get list of data items to annotate for a specific project and dataset
     * (without pagination - legacy)
     */
    @Transactional(readOnly = true)
    public List<DataItemResponse> getDataItemsToAnnotate(Long projectId, Long datasetId, Long userId) {
        // Verify user is an annotator in the project
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        // Verify dataset belongs to project
        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + datasetId));

        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new IllegalArgumentException("Dataset does not belong to this project");
        }

        // Get all data items for this dataset
        List<DataItem> dataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId);

        // Map to response with annotation status
        return dataItems.stream()
                .map(dataItem -> {
                    Optional<Annotation> existingAnnotation = annotationRepository
                            .findByDataItemId(dataItem.getId())
                            .stream()
                            .filter(a -> a.getAnnotator().getId().equals(userId))
                            .findFirst();

                    return DataItemResponse.builder()
                            .id(dataItem.getId())
                            .datasetId(dataItem.getDataset().getId())
                            .fileName(dataItem.getFileName())
                            .fileUrl(dataItem.getFileUrl())
                            .metadata(dataItem.getMetadata())
                            .hasAnnotation(existingAnnotation.isPresent())
                            .existingAnnotationId(existingAnnotation.map(Annotation::getId).orElse(null))
                            .build();
                })
                .collect(Collectors.toList());
    }

    /**
     * Save a new annotation for a data item
     */
    @Transactional
    public AnnotationResponse saveAnnotation(Long projectId, SaveAnnotationRequest request, Long userId) {
        // Get data item
        DataItem dataItem = dataItemRepository.findByIdAndIsDeletedFalse(request.getDataItemId())
                .orElseThrow(() -> new IllegalArgumentException("Data item not found: " + request.getDataItemId()));

        // Verify dataset belongs to project
        if (dataItem.getDataset().getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new IllegalArgumentException("Data item does not belong to this project");
        }

        // Verify user is an annotator in the project
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);
        
        // Get and validate AnnotatorTask
        AnnotatorTask annotatorTask = annotatorTaskRepository.findById(request.getAnnotatorTaskId())
                .orElseThrow(() -> new IllegalArgumentException("Annotator task not found: " + request.getAnnotatorTaskId()));
        
        // Verify task belongs to the correct annotator
        if (!annotatorTask.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This task does not belong to you");
        }
        
        // Verify task belongs to the correct project
        if (!annotatorTask.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("This task does not belong to the project");
        }

        // Create endpoint only: do not allow upsert behavior here.
        Optional<Annotation> existingAnnotation = annotationRepository
                .findByAnnotatorTaskIdAndDataItemId(annotatorTask.getId(), dataItem.getId())
                .filter(a -> a.getAnnotator().getId().equals(userId));

        if (existingAnnotation.isPresent()) {
            throw new IllegalArgumentException(
                    "Annotation already exists for this data item in the task. Use update endpoint instead.");
        }

        // New annotation is allowed only on ASSIGNED/IN_PROGRESS.
        if (annotatorTask.getStatus() != AnnotatorTaskStatus.ASSIGNED
                && annotatorTask.getStatus() != AnnotatorTaskStatus.IN_PROGRESS) {
            throw new IllegalArgumentException("Cannot annotate on a task with status: " + annotatorTask.getStatus());
        }

        if (annotatorTask.getStatus() == AnnotatorTaskStatus.ASSIGNED) {
            annotatorTask.setStatus(AnnotatorTaskStatus.IN_PROGRESS);
            annotatorTaskRepository.save(annotatorTask);
        }

        // Allow annotator to create new labels inside the task's label schema
        createMissingLabelsForTask(annotatorTask, request.getNewLabels());

        Annotation annotation = new Annotation();
        annotation.setDataItem(dataItem);
        annotation.setResultData(request.getResultData());
        annotation.setTimeSpentSeconds(request.getTimeSpentSeconds());

        // Fetch and set annotator from database
        User annotator = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        annotation.setAnnotator(annotator);

        // Link annotation to the selected task
        annotation.setAnnotatorTask(annotatorTask);

        annotation = annotationRepository.save(annotation);

        return mapToAnnotationResponse(annotation);
    }

    /**
     * Update an existing annotation by ID (mainly for rejected rework flow)
     */
    @Transactional
    public AnnotationResponse updateAnnotation(Long projectId, Long annotationId, SaveAnnotationRequest request, Long userId) {
        Annotation annotation = annotationRepository.findById(annotationId)
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + annotationId));

        if (!annotation.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This annotation does not belong to you");
        }

        if (!annotation.getAnnotatorTask().getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("This annotation does not belong to the project");
        }

        if (!annotation.getDataItem().getId().equals(request.getDataItemId())) {
            throw new IllegalArgumentException("Data item does not match the annotation");
        }

        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        AnnotatorTask annotatorTask = annotatorTaskRepository.findById(request.getAnnotatorTaskId())
                .orElseThrow(() -> new IllegalArgumentException("Annotator task not found: " + request.getAnnotatorTaskId()));

        if (!annotatorTask.getId().equals(annotation.getAnnotatorTask().getId())) {
            throw new IllegalArgumentException("Annotator task does not match the annotation");
        }

        if (!annotatorTask.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This task does not belong to you");
        }

        if (!annotatorTask.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("This task does not belong to the project");
        }

        Review latestReview = getLatestReview(annotation.getId());
        boolean isRejectedFixFlow = latestReview != null
                && latestReview.getStatus() == ReviewStatus.REJECTED
                && (annotatorTask.getStatus() == AnnotatorTaskStatus.SUBMITTED
                        || annotatorTask.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED);

        if (annotatorTask.getStatus() != AnnotatorTaskStatus.ASSIGNED
                && annotatorTask.getStatus() != AnnotatorTaskStatus.IN_PROGRESS
                && !isRejectedFixFlow) {
            throw new IllegalArgumentException("Cannot annotate on a task with status: " + annotatorTask.getStatus());
        }

        if (isRejectedFixFlow) {
            reopenAnnotatorTaskForRejectedFix(annotatorTask);
        } else if (annotatorTask.getStatus() == AnnotatorTaskStatus.ASSIGNED) {
            annotatorTask.setStatus(AnnotatorTaskStatus.IN_PROGRESS);
            annotatorTaskRepository.save(annotatorTask);
        }

        createMissingLabelsForTask(annotatorTask, request.getNewLabels());

        if (latestReview != null && latestReview.getStatus() == ReviewStatus.APPROVED) {
            throw new IllegalArgumentException("Cannot update annotation that has been approved");
        }

        annotation.setResultData(request.getResultData());
        annotation.setTimeSpentSeconds(request.getTimeSpentSeconds());
        annotation = annotationRepository.save(annotation);

        return mapToAnnotationResponse(annotation);
    }

    private Review getLatestReview(Long annotationId) {
        return reviewRepository.findByAnnotationId(annotationId).stream()
                .max(Comparator.comparing(Review::getReviewedAt))
                .orElse(null);
    }

    private void reopenAnnotatorTaskForRejectedFix(AnnotatorTask annotatorTask) {
        annotatorTask.setStatus(AnnotatorTaskStatus.REWORK_REQUIRED);
        annotatorTaskRepository.save(annotatorTask);

        List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(annotatorTask.getId());
        for (ReviewTask reviewTask : reviewTasks) {
            if (reviewTask.getStatus() == ReviewTaskStatus.COMPLETED) {
                reviewTask.setStatus(ReviewTaskStatus.WAITING_RELABEL_RESULT);
                reviewTaskRepository.save(reviewTask);
            }
        }
    }

    /**
     * Allow annotator to create label in current task schema while annotating
     */
    @Transactional
    public LabelResponse createLabelWhileAnnotating(Long projectId, Long taskId, CreateLabelRequest request, Long userId) {
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        AnnotatorTask annotatorTask = validateAnnotatorTaskAccess(projectId, taskId, userId);
        LabelSchema taskSchema = getTaskSchema(annotatorTask);

        String normalizedName = request.getLabelName() == null ? "" : request.getLabelName().trim();
        if (!StringUtils.hasText(normalizedName)) {
            throw new IllegalArgumentException("Label name is required");
        }

        Label existingLabel = labelRepository
                .findByLabelSchemaIdAndLabelNameIgnoreCase(taskSchema.getId(), normalizedName)
                .orElse(null);

        if (existingLabel != null) {
            return mapToLabelResponse(existingLabel);
        }

        Label label = new Label();
        label.setLabelSchema(taskSchema);
        label.setLabelName(normalizedName);
        label.setCreatedBy(annotatorTask.getAnnotator());

        Label savedLabel = labelRepository.save(label);
        return mapToLabelResponse(savedLabel);
    }

    @Transactional
    public LabelResponse updateLabelWhileAnnotating(Long projectId, Long taskId, Long labelId,
            UpdateLabelRequest request, Long userId) {
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        AnnotatorTask annotatorTask = validateAnnotatorTaskAccess(projectId, taskId, userId);
        LabelSchema taskSchema = getTaskSchema(annotatorTask);

        Label label = labelRepository.findById(labelId)
                .orElseThrow(() -> new IllegalArgumentException("Label not found: " + labelId));

        if (!label.getLabelSchema().getId().equals(taskSchema.getId())) {
            throw new IllegalArgumentException("Label does not belong to this task schema");
        }

        verifyLabelOwnership(label, userId);

        String normalizedName = request.getLabelName() == null ? "" : request.getLabelName().trim();
        if (!StringUtils.hasText(normalizedName)) {
            throw new IllegalArgumentException("Label name is required");
        }

        Label existingLabel = labelRepository
                .findByLabelSchemaIdAndLabelNameIgnoreCase(taskSchema.getId(), normalizedName)
                .orElse(null);
        if (existingLabel != null && !existingLabel.getId().equals(label.getId())) {
            throw new IllegalArgumentException("Label name already exists in this schema");
        }

        label.setLabelName(normalizedName);
        Label updatedLabel = labelRepository.save(label);
        return mapToLabelResponse(updatedLabel);
    }

    @Transactional
    public void deleteLabelWhileAnnotating(Long projectId, Long taskId, Long labelId, Long userId) {
        verifyProjectMember(projectId, userId, ProjectRole.ANNOTATOR);

        AnnotatorTask annotatorTask = validateAnnotatorTaskAccess(projectId, taskId, userId);
        LabelSchema taskSchema = getTaskSchema(annotatorTask);

        Label label = labelRepository.findById(labelId)
                .orElseThrow(() -> new IllegalArgumentException("Label not found: " + labelId));

        if (!label.getLabelSchema().getId().equals(taskSchema.getId())) {
            throw new IllegalArgumentException("Label does not belong to this task schema");
        }

        verifyLabelOwnership(label, userId);
        labelRepository.delete(label);
    }

    /**
     * Get annotation by ID
     */
    @Transactional(readOnly = true)
    public AnnotationResponse getAnnotation(Long annotationId, Long userId) {
        Annotation annotation = annotationRepository.findById(annotationId)
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + annotationId));

        // Verify user has access to this annotation
        Long projectId = annotation.getAnnotatorTask().getProject().getId();
        verifyProjectAccess(projectId, userId);

        return mapToAnnotationResponse(annotation);
    }

    /**
     * Get all annotations for a project by current user (with pagination)
     */
    @Transactional(readOnly = true)
    public PageResponse<AnnotationResponse> getMyAnnotations(Long projectId, Long userId, Pageable pageable) {
        // Verify user is a member of the project
        verifyProjectAccess(projectId, userId);

        // Get all annotations by this user for this project
        List<Annotation> allAnnotations = annotationRepository.findByAnnotatorId(userId)
                .stream()
                .filter(a -> a.getAnnotatorTask().getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        // Apply pagination manually
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), allAnnotations.size());

        List<AnnotationResponse> pageContent = allAnnotations.subList(start, end).stream()
                .map(this::mapToAnnotationResponse)
                .collect(Collectors.toList());

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allAnnotations.size());
    }

    /**
     * Get all annotations for a project by current user (without pagination)
     */
    @Transactional(readOnly = true)
    public List<AnnotationResponse> getMyAnnotations(Long projectId, Long userId) {
        // Verify user is a member of the project
        verifyProjectAccess(projectId, userId);

        // Get all annotations by this user for this project
        List<Annotation> annotations = annotationRepository.findByAnnotatorId(userId)
                .stream()
                .filter(a -> a.getAnnotatorTask().getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        return annotations.stream()
                .map(this::mapToAnnotationResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get annotation statistics for a project
     */
    @Transactional(readOnly = true)
    public AnnotationStatsResponse getAnnotationStats(Long projectId, Long userId) {
        // Verify user has access to this project
        verifyProjectAccess(projectId, userId);

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

        // Get all data items in project datasets
        List<DataItem> allDataItems = project.getDatasets().stream()
                .flatMap(dataset -> dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).stream())
                .collect(Collectors.toList());

        long totalItems = allDataItems.size();

        // Get annotations
        List<Annotation> annotations = allDataItems.stream()
                .flatMap(dataItem -> annotationRepository.findByDataItemId(dataItem.getId()).stream())
                .filter(a -> a.getAnnotator().getId().equals(userId))
                .collect(Collectors.toList());

        long annotatedItems = annotations.size();

        // Count by review status
        long approvedItems = 0;
        long rejectedItems = 0;
        long pendingItems = 0; // Annotations chưa được review

        for (Annotation annotation : annotations) {
            List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
            if (reviews.isEmpty()) {
                pendingItems++; // Chưa có review nào
            } else {
                Review latestReview = reviews.get(reviews.size() - 1);
                switch (latestReview.getStatus()) {
                    case APPROVED:
                        approvedItems++;
                        break;
                    case REJECTED:
                        rejectedItems++;
                        break;
                }
            }
        }

        double completionPercentage = totalItems > 0 ? (double) annotatedItems / totalItems * 100 : 0;

        return AnnotationStatsResponse.builder()
                .totalItems(totalItems)
                .annotatedItems(annotatedItems)
                .pendingItems(pendingItems)
                .approvedItems(approvedItems)
                .rejectedItems(rejectedItems)
                .needFixItems(0) // Không còn NEED_FIX status
                .completionPercentage(Math.round(completionPercentage * 100.0) / 100.0)
                .build();
    }

    /**
     * Delete annotation (soft delete - only if not reviewed)
     */
    @Transactional
    public void deleteAnnotation(Long annotationId, Long userId) {
        Annotation annotation = annotationRepository.findById(annotationId)
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + annotationId));

        // Verify ownership
        if (!annotation.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("You can only delete your own annotations");
        }

        // Check if has been reviewed
        List<Review> reviews = reviewRepository.findByAnnotationId(annotationId);
        if (!reviews.isEmpty()) {
            throw new IllegalArgumentException("Cannot delete annotation that has been reviewed");
        }

        annotationRepository.delete(annotation);
    }

    // Helper methods

    private void verifyProjectMember(Long projectId, Long userId, ProjectRole requiredRole) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new IllegalArgumentException("You are not a member of this project"));

        if (!member.getIsActive()) {
            throw new IllegalArgumentException("Your membership in this project is not active");
        }

        if (member.getProjectRole() != requiredRole) {
            throw new IllegalArgumentException("You must be a " + requiredRole + " to perform this action");
        }
    }

    private void createMissingLabelsForTask(AnnotatorTask task, List<NewLabelRequest> newLabels) {
        if (newLabels == null || newLabels.isEmpty()) {
            return;
        }

        LabelSchema taskSchema = task.getLabelSchema();
        if (taskSchema == null) {
            throw new IllegalArgumentException("Task does not have a label schema. Cannot create new labels.");
        }

        Long schemaId = taskSchema.getId();
        for (NewLabelRequest newLabel : newLabels) {
            if (newLabel == null || newLabel.getLabelName() == null) {
                continue;
            }

            String normalizedName = newLabel.getLabelName().trim();
            if (normalizedName.isEmpty()) {
                continue;
            }

            boolean exists = labelRepository
                    .findByLabelSchemaIdAndLabelNameIgnoreCase(schemaId, normalizedName)
                    .isPresent();
            if (exists) {
                continue;
            }

            Label label = new Label();
            label.setLabelSchema(taskSchema);
            label.setLabelName(normalizedName);
            label.setCreatedBy(task.getAnnotator());
            labelRepository.save(label);
        }
    }

    private AnnotatorTask validateAnnotatorTaskAccess(Long projectId, Long taskId, Long userId) {
        AnnotatorTask annotatorTask = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Annotator task not found: " + taskId));

        if (!annotatorTask.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This task does not belong to you");
        }

        if (!annotatorTask.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("This task does not belong to the project");
        }

        return annotatorTask;
    }

    private LabelSchema getTaskSchema(AnnotatorTask annotatorTask) {
        LabelSchema taskSchema = annotatorTask.getLabelSchema();
        if (taskSchema == null) {
            throw new IllegalArgumentException("Task does not have a label schema");
        }
        return taskSchema;
    }

    private void verifyLabelOwnership(Label label, Long userId) {
        if (label.getCreatedBy() == null || !label.getCreatedBy().getId().equals(userId)) {
            throw new IllegalArgumentException("You can only modify labels created by yourself");
        }
    }

    private void verifyProjectAccess(Long projectId, Long userId) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new IllegalArgumentException("You are not a member of this project"));

        if (!member.getIsActive()) {
            throw new IllegalArgumentException("Your membership in this project is not active");
        }
    }

    private AnnotationResponse mapToAnnotationResponse(Annotation annotation) {
        // Get latest review if exists
        List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
        Review latestReview = reviews.isEmpty() ? null : reviews.get(reviews.size() - 1);

        return AnnotationResponse.builder()
                .id(annotation.getId())
                .taskId(annotation.getAnnotatorTask().getId())
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .createdAt(annotation.getCreatedAt())
                .reviewStatus(latestReview != null ? latestReview.getStatus().toString() : "NOT_REVIEWED")
                .reviewComment(latestReview != null ? latestReview.getComment() : null)
                .build();
    }

    private LabelResponse mapToLabelResponse(Label label) {
        return new LabelResponse(
                label.getId(),
                label.getLabelSchema().getId(),
                label.getLabelName(),
                label.getCreatedBy() != null ? label.getCreatedBy().getId() : null);
    }

    /**
     * Get all annotations that need to be fixed (REJECTED) for current user
     * annotator
     */
    @Transactional(readOnly = true)
    public List<AnnotationToFixResponse> getAnnotationsToFix(Long annotatorId) {
        List<Review> reviews = reviewRepository.findRejectedOrNeedFixByAnnotatorId(annotatorId);

        return reviews.stream()
                .map(this::mapToAnnotationToFixResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get annotations that need to be fixed (REJECTED) for a specific
     * project
     */
    @Transactional(readOnly = true)
    public List<AnnotationToFixResponse> getAnnotationsToFixByProject(Long annotatorId, Long projectId) {
        // Verify user is a member of the project
        verifyProjectAccess(projectId, annotatorId);

        List<Review> reviews = reviewRepository.findRejectedOrNeedFixByAnnotatorIdAndProjectId(annotatorId, projectId);

        return reviews.stream()
                .map(this::mapToAnnotationToFixResponse)
                .collect(Collectors.toList());
    }

    private AnnotationToFixResponse mapToAnnotationToFixResponse(Review review) {
        Annotation annotation = review.getAnnotation();
        AnnotatorTask task = annotation.getAnnotatorTask();
        Project project = task.getProject();

        return AnnotationToFixResponse.builder()
                .annotationId(annotation.getId())
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .annotatedAt(annotation.getCreatedAt())
                .taskId(task.getId())
                .taskStatus(task.getStatus().toString())
                .projectId(project.getId())
                .projectName(project.getName())
                .reviewId(review.getId())
                .reviewStatus(review.getStatus().toString())
                .reviewComment(review.getComment())
                .reviewerId(review.getReviewer().getId())
                .reviewerName(review.getReviewer().getFullName())
                .reviewedAt(review.getReviewedAt())
                .build();
    }

    /**
     * Get approved annotations for current user in a project
     */
    @Transactional(readOnly = true)
    public PageResponse<AnnotationResponse> getApprovedAnnotations(Long projectId, Long userId, Pageable pageable) {
        // Verify user is a member of the project
        verifyProjectAccess(projectId, userId);

        // Get all annotations by this user for this project that have been approved
        List<Annotation> allAnnotations = annotationRepository.findByAnnotatorId(userId)
                .stream()
                .filter(a -> a.getAnnotatorTask().getProject().getId().equals(projectId))
                .filter(a -> {
                    // Check if annotation has been approved
                    List<Review> reviews = reviewRepository.findByAnnotationId(a.getId());
                    return reviews.stream()
                            .anyMatch(r -> r.getStatus() == ReviewStatus.APPROVED);
                })
                .collect(Collectors.toList());

        // Apply pagination manually
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), allAnnotations.size());

        List<AnnotationResponse> pageContent = allAnnotations.subList(start, end).stream()
                .map(this::mapToAnnotationResponse)
                .collect(Collectors.toList());

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allAnnotations.size());
    }

    /**
     * Get data items for a specific task
     */
    @Transactional(readOnly = true)
    public PageResponse<DataItemResponse> getDataItemsForTask(Long taskId, Long userId, Pageable pageable) {
        // Get and verify task
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        // Verify task belongs to user
        if (!task.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This task does not belong to you");
        }

        // Get data items from task's dataset
        Long datasetId = task.getDataset().getId();
        Page<DataItem> dataItemsPage = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId, pageable);
        Map<Long, Annotation> annotationByDataItemId = annotationRepository.findByAnnotatorTaskId(taskId)
                .stream()
                .collect(Collectors.toMap(
                        annotation -> annotation.getDataItem().getId(),
                        annotation -> annotation,
                        (first, second) -> first));

        // Map to response with annotation status
        List<DataItemResponse> responses = dataItemsPage.getContent().stream()
                .map(dataItem -> {
                    Annotation existingAnnotation = annotationByDataItemId.get(dataItem.getId());

                    return DataItemResponse.builder()
                            .id(dataItem.getId())
                            .datasetId(dataItem.getDataset().getId())
                            .fileName(dataItem.getFileName())
                            .fileUrl(dataItem.getFileUrl())
                            .metadata(dataItem.getMetadata())
                            .hasAnnotation(existingAnnotation != null)
                            .existingAnnotationId(existingAnnotation != null ? existingAnnotation.getId() : null)
                            .build();
                })
                .collect(Collectors.toList());

        Page<DataItemResponse> responsePage = new PageImpl<>(responses, pageable, dataItemsPage.getTotalElements());
        return PageResponse.of(responsePage);
    }

    /**
     * Get annotations for a specific task
     */
    @Transactional(readOnly = true)
    public PageResponse<AnnotationResponse> getAnnotationsForTask(Long taskId, Long userId, Pageable pageable) {
        // Get and verify task
        AnnotatorTask task = annotatorTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found: " + taskId));

        // Verify task belongs to user
        if (!task.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("This task does not belong to you");
        }

        // Get all annotations for this task
        List<Annotation> allAnnotations = annotationRepository.findByAnnotatorTaskId(taskId);

        // Apply pagination manually
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), allAnnotations.size());

        List<AnnotationResponse> pageContent = allAnnotations.subList(start, end).stream()
                .map(this::mapToAnnotationResponse)
                .collect(Collectors.toList());

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allAnnotations.size());
    }
}
