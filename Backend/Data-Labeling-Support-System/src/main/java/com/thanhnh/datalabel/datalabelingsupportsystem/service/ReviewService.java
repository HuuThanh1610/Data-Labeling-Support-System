package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorTypeResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.PendingAnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ResubmittedAnnotationResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ReviewStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ErrorType;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewError;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewErrorId;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ErrorTypeRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewErrorRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final AnnotationRepository annotationRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectRepository projectRepository;
    private final ErrorTypeRepository errorTypeRepository;
    private final ReviewErrorRepository reviewErrorRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final UserRepository userRepository;

    /**
     * Get list of annotations waiting for review in a project
     * Optimized: Uses database query to filter pending annotations
     * Only shows annotations from AnnotatorTasks that the reviewer has ReviewTask for
     */
    @Transactional(readOnly = true)
    public List<PendingAnnotationResponse> getPendingAnnotations(Long projectId, Long userId) {
        // Verify user is a reviewer in the project
        verifyProjectMember(projectId, userId, ProjectRole.REVIEWER);

        // Get pending annotations using optimized query
        // This query:
        // 1. Only gets annotations from AnnotatorTasks where reviewer has ReviewTask
        // 2. Filters in database (not in memory)
        // 3. Handles REJECTED annotations that need re-review
        List<Annotation> annotations = annotationRepository
                .findPendingAnnotationsForReviewerInProject(userId, projectId);

        return annotations.stream()
                .map(this::mapToPendingAnnotationResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get list of annotations waiting for review in a project (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<PendingAnnotationResponse> getPendingAnnotations(Long projectId, Long userId,
            Pageable pageable) {
        // Get all pending annotations first
        List<PendingAnnotationResponse> allPending = getPendingAnnotations(projectId, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allPending.size());

        List<PendingAnnotationResponse> pageContent = allPending.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allPending.size());
    }

    /**
     * Get all annotations waiting for review (across all projects for this
     * reviewer)
     */
    @Transactional(readOnly = true)
    public List<PendingAnnotationResponse> getAllPendingAnnotations(Long userId) {
        // Get all projects where user is a reviewer
        List<ProjectMember> reviewerMemberships = projectMemberRepository
                .findByUserIdAndIsActiveTrue(userId)
                .stream()
                .filter(member -> member.getProjectRole() == ProjectRole.REVIEWER)
                .collect(Collectors.toList());

        // Get all pending annotations from these projects
        return reviewerMemberships.stream()
                .flatMap(member -> {
                    try {
                        return getPendingAnnotations(member.getProject().getId(), userId).stream();
                    } catch (Exception e) {
                        // Return empty stream instead of null to avoid NullPointerException
                        return java.util.stream.Stream.empty();
                    }
                })
                .collect(Collectors.toList());
    }

    /**
     * Get all annotations waiting for review across all projects (paginated
     * version)
     */
    @Transactional(readOnly = true)
    public PageResponse<PendingAnnotationResponse> getAllPendingAnnotations(Long userId, Pageable pageable) {
        // Get all pending annotations first
        List<PendingAnnotationResponse> allPending = getAllPendingAnnotations(userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allPending.size());

        List<PendingAnnotationResponse> pageContent = allPending.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allPending.size());
    }

    /**
     * Submit a review for an annotation
     */
    @Transactional
    public ReviewResponse submitReview(ReviewRequest request, Long userId) {
        // Get annotation
        Annotation annotation = annotationRepository.findById(request.getAnnotationId())
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + request.getAnnotationId()));

        // Get project ID from annotation
        Long projectId = annotation.getAnnotatorTask().getProject().getId();

        // Verify user is a reviewer in the project
        verifyProjectMember(projectId, userId, ProjectRole.REVIEWER);

        // Cannot review own annotation
        if (annotation.getAnnotator().getId().equals(userId)) {
            throw new IllegalArgumentException("You cannot review your own annotation");
        }

        // Validate review status
        if (request.getStatus() == null) {
            throw new IllegalArgumentException("Review status is required");
        }

        // If rejecting or requesting fix, comment is required
        if (request.getStatus() == ReviewStatus.REJECTED
                && (request.getComment() == null || request.getComment().trim().isEmpty())) {
            throw new IllegalArgumentException("Comment is required when rejecting or requesting fixes");
        }

        // Get and validate ReviewTask
        ReviewTask reviewTask = reviewTaskRepository.findById(request.getReviewTaskId())
                .orElseThrow(() -> new IllegalArgumentException("Review task not found: " + request.getReviewTaskId()));
        
        // Verify task belongs to the correct reviewer
        if (!reviewTask.getReviewer().getId().equals(userId)) {
            throw new IllegalArgumentException("This review task does not belong to you");
        }
        
        // Verify review task is for the same project
        if (!reviewTask.getAnnotatorTask().getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("This review task does not belong to the project");
        }
        
        // Verify task status is valid for review (PENDING_REVIEW or IN_PROGRESS).
        // Keep ASSIGNED for backward compatibility with old data.
        if (reviewTask.getStatus() != ReviewTaskStatus.PENDING_REVIEW
            && reviewTask.getStatus() != ReviewTaskStatus.WAITING_RELABEL_RESULT
            && reviewTask.getStatus() != ReviewTaskStatus.ASSIGNED
            && reviewTask.getStatus() != ReviewTaskStatus.IN_PROGRESS) {
            throw new IllegalArgumentException("Cannot submit review for a task with status: " + reviewTask.getStatus());
        }
        
        // Auto-update task status to IN_PROGRESS if reviewer starts from waiting state.
        if (reviewTask.getStatus() == ReviewTaskStatus.PENDING_REVIEW
            || reviewTask.getStatus() == ReviewTaskStatus.WAITING_RELABEL_RESULT
            || reviewTask.getStatus() == ReviewTaskStatus.ASSIGNED) {
            reviewTask.setStatus(ReviewTaskStatus.IN_PROGRESS);
            reviewTaskRepository.save(reviewTask);
        }

        // Create review
        Review review = new Review();
        review.setAnnotation(annotation);

        // Fetch and set reviewer from database (FIXED: was creating new User())
        User reviewer = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        review.setReviewer(reviewer);
        
        // Set review task (FIXED: This was missing and would cause database constraint violation)
        review.setReviewTask(reviewTask);

        review.setStatus(request.getStatus());
        review.setComment(request.getComment());

        review = reviewRepository.save(review);

        // Save error types if provided
        if (request.getErrorTypeIds() != null && !request.getErrorTypeIds().isEmpty()) {
            saveReviewErrors(review, request.getErrorTypeIds());
        }

        return mapToReviewResponse(review);
    }

    /**
     * Get review history for an annotation
     */
    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewHistory(Long annotationId, Long userId) {
        // Get annotation
        Annotation annotation = annotationRepository.findById(annotationId)
                .orElseThrow(() -> new IllegalArgumentException("Annotation not found: " + annotationId));

        // Verify user has access to this project
        Long projectId = annotation.getAnnotatorTask().getProject().getId();
        verifyProjectAccess(projectId, userId);

        // Get all reviews for this annotation
        List<Review> reviews = reviewRepository.findByAnnotationId(annotationId);

        return reviews.stream()
                .map(this::mapToReviewResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get review history for an annotation (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getReviewHistory(Long annotationId, Long userId, Pageable pageable) {
        // Get all review history first
        List<ReviewResponse> allHistory = getReviewHistory(annotationId, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allHistory.size());

        List<ReviewResponse> pageContent = allHistory.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allHistory.size());
    }

    /**
     * Get all reviews submitted by the current user
     */
    @Transactional(readOnly = true)
    public List<ReviewResponse> getMyReviews(Long projectId, Long userId) {
        // Verify user is a member of the project
        verifyProjectAccess(projectId, userId);

        // Get all reviews by this user for this project
        List<Review> reviews = reviewRepository.findByReviewerId(userId)
                .stream()
                .filter(r -> r.getAnnotation().getAnnotatorTask().getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        return reviews.stream()
                .map(this::mapToReviewResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get all reviews submitted by the current user (paginated version)
     */
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getMyReviews(Long projectId, Long userId, Pageable pageable) {
        // Get all reviews first
        List<ReviewResponse> allReviews = getMyReviews(projectId, userId);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), allReviews.size());

        List<ReviewResponse> pageContent = allReviews.subList(start, end);

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allReviews.size());
    }

    /**
     * Get review statistics for a project
     */
    @Transactional(readOnly = true)
    public ReviewStatsResponse getReviewStats(Long projectId, Long userId) {
        // Verify user has access to this project
        verifyProjectAccess(projectId, userId);

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

        // Get all annotations in the project
        List<Annotation> allAnnotations = project.getDatasets().stream()
                .flatMap(dataset -> dataset.getDataItems().stream())
                .flatMap(dataItem -> annotationRepository.findByDataItemId(dataItem.getId()).stream())
                .collect(Collectors.toList());

        long totalAnnotations = allAnnotations.size();
        long pendingReview = 0; // Annotations chưa được review
        long approved = 0;
        long rejected = 0;

        for (Annotation annotation : allAnnotations) {
            List<Review> reviews = reviewRepository.findByAnnotationId(annotation.getId());
            if (reviews.isEmpty()) {
                pendingReview++; // Chưa có review nào
            } else {
                Review latestReview = reviews.get(reviews.size() - 1);
                switch (latestReview.getStatus()) {
                    case APPROVED:
                        approved++;
                        break;
                    case REJECTED:
                        rejected++;
                        break;
                }
            }
        }

        double reviewCompletionRate = totalAnnotations > 0
                ? (double) (approved + rejected) / totalAnnotations * 100
                : 0;

        return ReviewStatsResponse.builder()
                .totalAnnotations(totalAnnotations)
                .pendingReview(pendingReview)
                .approved(approved)
                .rejected(rejected)
                .needFix(0) // Không còn NEED_FIX status
                .reviewCompletionRate(Math.round(reviewCompletionRate * 100.0) / 100.0)
                .build();
    }

    /**
     * Update an existing review
     */
    @Transactional
    public ReviewResponse updateReview(Long reviewId, ReviewRequest request, Long userId) {
        // Get review
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found: " + reviewId));

        // Verify ownership
        if (!review.getReviewer().getId().equals(userId)) {
            throw new IllegalArgumentException("You can only update your own reviews");
        }

        // Update review
        review.setStatus(request.getStatus());
        review.setComment(request.getComment());

        review = reviewRepository.save(review);

        // Update error types: delete old ones and add new ones
        // Delete existing error types for this review
        List<ReviewError> existingErrors = reviewErrorRepository.findByReviewId(reviewId);
        if (!existingErrors.isEmpty()) {
            reviewErrorRepository.deleteAll(existingErrors);
        }

        // Save new error types if provided
        if (request.getErrorTypeIds() != null && !request.getErrorTypeIds().isEmpty()) {
            saveReviewErrors(review, request.getErrorTypeIds());
        }

        return mapToReviewResponse(review);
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

    private PendingAnnotationResponse mapToPendingAnnotationResponse(Annotation annotation) {
        return PendingAnnotationResponse.builder()
                .annotationId(annotation.getId())
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .annotatedAt(annotation.getCreatedAt())
                .projectId(annotation.getAnnotatorTask().getProject().getId())
                .projectName(annotation.getAnnotatorTask().getProject().getName())
                .build();
    }

    private ReviewResponse mapToReviewResponse(Review review) {
        // Get error types for this review
        List<ReviewError> reviewErrors = reviewErrorRepository.findByReviewId(review.getId());
        List<ErrorTypeResponse> errorTypes = reviewErrors.stream()
                .map(re -> ErrorTypeResponse.builder()
                        .id(re.getErrorType().getId())
                        .name(re.getErrorType().getName())
                        .severity(re.getErrorType().getSeverity())
                        .build())
                .collect(Collectors.toList());

        return ReviewResponse.builder()
                .id(review.getId())
                .annotationId(review.getAnnotation().getId())
                .reviewerId(review.getReviewer().getId())
                .reviewerName(review.getReviewer().getFullName())
                .status(review.getStatus())
                .comment(review.getComment())
                .reviewedAt(review.getReviewedAt())
                .errorTypes(errorTypes)
                .build();
    }

    /**
     * Save error types for a review
     */
    private void saveReviewErrors(Review review, List<Long> errorTypeIds) {
        for (Long errorTypeId : errorTypeIds) {
            ErrorType errorType = errorTypeRepository.findById(errorTypeId)
                    .orElseThrow(() -> new IllegalArgumentException("Error type not found: " + errorTypeId));

            ReviewErrorId reviewErrorId = new ReviewErrorId(review.getId(), errorTypeId);
            ReviewError reviewError = new ReviewError();
            reviewError.setId(reviewErrorId);
            reviewError.setReview(review);
            reviewError.setErrorType(errorType);

            reviewErrorRepository.save(reviewError);
        }
    }

    /**
     * Get annotations that were rejected/need fix by current reviewer and may have
     * been resubmitted
     */
    @Transactional(readOnly = true)
    public List<ResubmittedAnnotationResponse> getResubmittedAnnotations(Long reviewerId) {
        List<Review> rejectedReviews = reviewRepository.findRejectedOrNeedFixByReviewerId(reviewerId);

        return rejectedReviews.stream()
                .map(this::mapToResubmittedAnnotationResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get annotations that were rejected/need fix by current reviewer in a specific
     * project
     */
    @Transactional(readOnly = true)
    public List<ResubmittedAnnotationResponse> getResubmittedAnnotationsByProject(Long reviewerId, Long projectId) {
        // Verify user is a reviewer in the project
        verifyProjectMember(projectId, reviewerId, ProjectRole.REVIEWER);

        List<Review> rejectedReviews = reviewRepository.findRejectedOrNeedFixByReviewerIdAndProjectId(reviewerId,
                projectId);

        return rejectedReviews.stream()
                .map(this::mapToResubmittedAnnotationResponse)
                .collect(Collectors.toList());
    }

    private ResubmittedAnnotationResponse mapToResubmittedAnnotationResponse(Review previousReview) {
        Annotation annotation = previousReview.getAnnotation();
        AnnotatorTask task = annotation.getAnnotatorTask();
        Project project = task.getProject();

        // Get all reviews for this annotation to check if there's a newer review
        List<Review> allReviews = reviewRepository.findByAnnotationId(annotation.getId());

        // Sort by reviewedAt to find the latest review
        allReviews.sort((r1, r2) -> r2.getReviewedAt().compareTo(r1.getReviewedAt()));

        Review latestReview = allReviews.isEmpty() ? null : allReviews.get(0);
        boolean hasNewReview = latestReview != null && !latestReview.getId().equals(previousReview.getId());

        return ResubmittedAnnotationResponse.builder()
                .annotationId(annotation.getId())
                .dataItemId(annotation.getDataItem().getId())
                .dataItemFileName(annotation.getDataItem().getFileName())
                .dataItemFileUrl(annotation.getDataItem().getFileUrl())
                .resultData(annotation.getResultData())
                .timeSpentSeconds(annotation.getTimeSpentSeconds())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .annotatedAt(annotation.getCreatedAt())
                .taskId(task.getId())
                .taskStatus(task.getStatus().toString())
                .projectId(project.getId())
                .projectName(project.getName())
                .previousReviewId(previousReview.getId())
                .previousReviewStatus(previousReview.getStatus().toString())
                .previousReviewComment(previousReview.getComment())
                .previousReviewedAt(previousReview.getReviewedAt())
                .hasNewReview(hasNewReview)
                .latestReviewStatus(latestReview != null ? latestReview.getStatus().toString() : null)
                .build();
    }

    /**
     * Get approved reviews by current reviewer in a project with pagination
     * Filters reviews with APPROVED status
     */
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getApprovedReviews(Long projectId, Long userId, Pageable pageable) {
        // Verify user is a reviewer in the project
        verifyProjectMember(projectId, userId, ProjectRole.REVIEWER);

        // Get all reviews by this reviewer in the project with APPROVED status
        List<Review> allReviews = reviewRepository.findByReviewerIdAndAnnotation_AnnotatorTask_ProjectIdAndStatus(
                userId, projectId, ReviewStatus.APPROVED);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), allReviews.size());

        List<ReviewResponse> pageContent = allReviews.subList(start, end).stream()
                .map(this::mapToReviewResponse)
                .collect(Collectors.toList());

        return PageResponse.of(pageContent, pageable.getPageNumber(), pageable.getPageSize(), allReviews.size());
    }
}
