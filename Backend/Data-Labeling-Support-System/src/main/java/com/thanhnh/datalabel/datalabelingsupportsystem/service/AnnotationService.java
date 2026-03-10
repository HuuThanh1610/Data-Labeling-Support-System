package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.annotation.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnnotationService {

    private final AnnotationRepository annotationRepository;
    private final DataItemRepository dataItemRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ReviewRepository reviewRepository;
    private final ProjectRepository projectRepository;
    private final DatasetRepository datasetRepository;
    private final AnnotationTaskRepository annotationTaskRepository;
    private final LabelSchemaRepository labelSchemaRepository;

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
     * Save or update annotation for a data item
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

        // Check if annotation already exists for this user and data item
        Optional<Annotation> existingAnnotation = annotationRepository
                .findByDataItemId(dataItem.getId())
                .stream()
                .filter(a -> a.getAnnotator().getId().equals(userId))
                .findFirst();

        Annotation annotation;
        if (existingAnnotation.isPresent()) {
            // Update existing annotation
            annotation = existingAnnotation.get();

            // Check if annotation has been reviewed and approved
            List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
            boolean hasApprovedReview = reviews.stream()
                    .anyMatch(r -> r.getStatus() == ReviewStatus.APPROVED);

            if (hasApprovedReview) {
                throw new IllegalArgumentException("Cannot update annotation that has been approved");
            }

            annotation.setResultData(request.getResultData());
            annotation.setTimeSpentSeconds(request.getTimeSpentSeconds());
        } else {
            // Create new annotation
            annotation = new Annotation();
            annotation.setDataItem(dataItem);
            annotation.setResultData(request.getResultData());
            annotation.setTimeSpentSeconds(request.getTimeSpentSeconds());

            // Set annotator
            User annotator = new User();
            annotator.setId(userId);
            annotation.setAnnotator(annotator);

            // Find or create task for this project/dataset
            AnnotationTask task = findOrCreateTask(projectId, dataItem.getDataset());
            annotation.setTask(task);
        }

        annotation = annotationRepository.save(annotation);

        return mapToAnnotationResponse(annotation);
    }

    /**
     * Get annotation by ID
     */
    @Transactional(readOnly = true)
    public AnnotationResponse getAnnotation(Long annotationId, Long userId) {
        Annotation annotation = annotationRepository.findById(annotationId)
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + annotationId));

        // Verify user has access to this annotation
        Long projectId = annotation.getTask().getProject().getId();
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
                .filter(a -> a.getTask().getProject().getId().equals(projectId))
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
                .filter(a -> a.getTask().getProject().getId().equals(projectId))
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
        long needFixItems = 0;
        long pendingItems = 0;

        for (Annotation annotation : annotations) {
            List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
            if (reviews.isEmpty()) {
                pendingItems++;
            } else {
                Review latestReview = reviews.get(reviews.size() - 1);
                switch (latestReview.getStatus()) {
                    case APPROVED:
                        approvedItems++;
                        break;
                    case REJECTED:
                        rejectedItems++;
                        break;
                    case NEED_FIX:
                        needFixItems++;
                        break;
                    case PENDING:
                        pendingItems++;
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
                .needFixItems(needFixItems)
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
                .taskId(annotation.getTask().getId())
                .projectId(annotation.getTask().getProject().getId())
                .projectName(annotation.getTask().getProject().getName())
                .datasetId(annotation.getTask().getDataset().getId())
                .datasetName(annotation.getTask().getDataset().getName())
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

    /**
     * Find existing task or create a new one for the project/dataset
     */
    private AnnotationTask findOrCreateTask(Long projectId, Dataset dataset) {
        // Try to find existing task for this project and dataset
        Optional<AnnotationTask> existingTask = annotationTaskRepository
                .findFirstByProjectIdAndDatasetIdOrderByIdDesc(projectId, dataset.getId());

        if (existingTask.isPresent()) {
            return existingTask.get();
        }

        // Create new task
        AnnotationTask newTask = new AnnotationTask();

        Project project = new Project();
        project.setId(projectId);
        newTask.setProject(project);

        newTask.setDataset(dataset);

        // Try to find an active label schema for the project
        List<LabelSchema> labelSchemas = labelSchemaRepository.findByProjectIdAndIsActiveTrue(projectId);
        if (!labelSchemas.isEmpty()) {
            newTask.setLabelSchema(labelSchemas.get(0));
        } else {
            // If no active schema, try to find any schema
            List<LabelSchema> allSchemas = labelSchemaRepository.findByProjectId(projectId);
            if (!allSchemas.isEmpty()) {
                newTask.setLabelSchema(allSchemas.get(0));
            } else {
                throw new IllegalArgumentException("No label schema found for project: " + projectId);
            }
        }

        newTask.setStatus(TaskStatus.IN_PROGRESS);

        return annotationTaskRepository.save(newTask);
    }

    /**
     * Get submitted annotations in projects where the user is an active reviewer
     */
    @Transactional(readOnly = true)
    public List<AnnotationResponse> getAnnotationsFromSubmittedTasks(Long reviewerId) {
        Set<Long> reviewerProjectIds = projectMemberRepository.findByUserIdAndIsActiveTrue(reviewerId).stream()
                .filter(member -> member.getProjectRole() == ProjectRole.REVIEWER)
                .map(member -> member.getProject().getId())
                .collect(Collectors.toSet());

        if (reviewerProjectIds.isEmpty()) {
            return List.of();
        }

        List<Annotation> annotations = annotationRepository.findBySubmittedTaskStatus().stream()
                .filter(annotation -> reviewerProjectIds.contains(annotation.getTask().getProject().getId()))
                .collect(Collectors.toList());

        return annotations.stream()
                .map(this::mapToAnnotationResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get all annotations that need to be fixed (REJECTED or NEED_FIX) for current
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
     * Get annotations that need to be fixed (REJECTED or NEED_FIX) for a specific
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
        AnnotationTask task = annotation.getTask();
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
}
