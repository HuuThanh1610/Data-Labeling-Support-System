package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.AnnotatorProductivityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.AnnotatorQualityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.DashboardSummaryResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.ProductivityTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.QualityOverviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.QualityTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.SlaComplianceResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.SlaTrendPointResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.SlaUserComplianceResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.TeamProductivityResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dashboard.TrendPeriod;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ManagerDashboardService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewTaskRepository reviewTaskRepository;

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);

        return DashboardSummaryResponse.builder()
                .qualityOverview(getQualityOverviewInternal(projectId))
                .teamProductivity(getTeamProductivityInternal(projectId))
                .slaCompliance(getSlaComplianceInternal(projectId))
                .build();
    }

    @Transactional(readOnly = true)
    public QualityOverviewResponse getQualityOverview(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);
        return getQualityOverviewInternal(projectId);
    }

    @Transactional(readOnly = true)
    public List<AnnotatorQualityResponse> getAnnotatorQuality(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);

        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskProjectId(projectId);
        if (annotations.isEmpty()) {
            return new ArrayList<>();
        }

        Map<Long, Review> latestReviewsByAnnotationId = getLatestReviewsByAnnotationId(projectId);

        Map<Long, List<Annotation>> annotationsByAnnotator = annotations.stream()
                .collect(Collectors.groupingBy(a -> a.getAnnotator().getId()));

        List<AnnotatorQualityResponse> result = new ArrayList<>();

        for (Map.Entry<Long, List<Annotation>> entry : annotationsByAnnotator.entrySet()) {
            List<Annotation> annotatorAnnotations = entry.getValue();

            long approvedCount = 0L;
            long rejectedCount = 0L;

            for (Annotation annotation : annotatorAnnotations) {
                Review latestReview = latestReviewsByAnnotationId.get(annotation.getId());
                if (latestReview == null) {
                    continue;
                }
                if (latestReview.getStatus() == ReviewStatus.APPROVED) {
                    approvedCount++;
                } else if (latestReview.getStatus() == ReviewStatus.REJECTED) {
                    rejectedCount++;
                }
            }

            long totalReviewed = approvedCount + rejectedCount;
            User annotator = annotatorAnnotations.get(0).getAnnotator();

            result.add(AnnotatorQualityResponse.builder()
                    .annotatorId(annotator.getId())
                    .annotatorName(annotator.getFullName())
                    .annotatorEmail(annotator.getEmail())
                    .totalReviewed(totalReviewed)
                    .approvedCount(approvedCount)
                    .rejectedCount(rejectedCount)
                    .approvalRate(percentage(approvedCount, totalReviewed))
                    .rejectionRate(percentage(rejectedCount, totalReviewed))
                    .build());
        }

        return result.stream()
                .sorted(Comparator
                        .comparingLong(AnnotatorQualityResponse::getTotalReviewed)
                        .reversed()
                        .thenComparing(AnnotatorQualityResponse::getAnnotatorName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AnnotatorProductivityResponse> getAnnotatorProductivity(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);
        return getAnnotatorProductivityInternal(projectId);
    }

    @Transactional(readOnly = true)
    public TeamProductivityResponse getTeamProductivity(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);
        return getTeamProductivityInternal(projectId);
    }

    @Transactional(readOnly = true)
    public SlaComplianceResponse getSlaCompliance(Long projectId, Long userId) {
        verifyDashboardAccess(projectId, userId);
        return getSlaComplianceInternal(projectId);
    }

    @Transactional(readOnly = true)
    public List<QualityTrendPointResponse> getQualityTrend(Long projectId, Long userId, TrendPeriod period, int range) {
        verifyDashboardAccess(projectId, userId);

        int safeRange = normalizeRange(range);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = calculateStartDate(now, period, safeRange);

        List<Review> reviews = reviewRepository.findByAnnotationAnnotatorTaskProjectId(projectId)
                .stream()
                .filter(r -> r.getReviewedAt() != null)
                .filter(r -> !r.getReviewedAt().isBefore(start))
                .collect(Collectors.toList());

        Map<LocalDate, List<Review>> grouped = reviews.stream()
                .collect(Collectors.groupingBy(r -> bucketDate(r.getReviewedAt().toLocalDate(), period)));

        List<LocalDate> buckets = generateBuckets(start.toLocalDate(), now.toLocalDate(), period);
        List<QualityTrendPointResponse> result = new ArrayList<>();

        for (LocalDate bucket : buckets) {
            List<Review> bucketReviews = grouped.getOrDefault(bucket, new ArrayList<>());
            long approvedCount = bucketReviews.stream().filter(r -> r.getStatus() == ReviewStatus.APPROVED).count();
            long rejectedCount = bucketReviews.stream().filter(r -> r.getStatus() == ReviewStatus.REJECTED).count();
            long totalReviewed = approvedCount + rejectedCount;

            result.add(QualityTrendPointResponse.builder()
                    .periodLabel(formatPeriod(bucket, period))
                    .totalReviewed(totalReviewed)
                    .approvedCount(approvedCount)
                    .rejectedCount(rejectedCount)
                    .approvalRate(percentage(approvedCount, totalReviewed))
                    .build());
        }

        return result;
    }

    @Transactional(readOnly = true)
    public List<ProductivityTrendPointResponse> getProductivityTrend(
            Long projectId,
            Long userId,
            TrendPeriod period,
            int range) {
        verifyDashboardAccess(projectId, userId);

        int safeRange = normalizeRange(range);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = calculateStartDate(now, period, safeRange);

        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskProjectId(projectId)
                .stream()
                .filter(a -> a.getCreatedAt() != null)
                .filter(a -> !a.getCreatedAt().isBefore(start))
                .collect(Collectors.toList());

        Map<LocalDate, List<Annotation>> grouped = annotations.stream()
                .collect(Collectors.groupingBy(a -> bucketDate(a.getCreatedAt().toLocalDate(), period)));

        List<LocalDate> buckets = generateBuckets(start.toLocalDate(), now.toLocalDate(), period);
        List<ProductivityTrendPointResponse> result = new ArrayList<>();

        for (LocalDate bucket : buckets) {
            List<Annotation> bucketAnnotations = grouped.getOrDefault(bucket, new ArrayList<>());
            long totalAnnotations = bucketAnnotations.size();
            long totalTimeSpent = bucketAnnotations.stream()
                    .map(Annotation::getTimeSpentSeconds)
                    .filter(v -> v != null && v > 0)
                    .mapToLong(Integer::longValue)
                    .sum();

            result.add(ProductivityTrendPointResponse.builder()
                    .periodLabel(formatPeriod(bucket, period))
                    .totalAnnotations(totalAnnotations)
                    .totalTimeSpentSeconds(totalTimeSpent)
                    .avgTimePerAnnotationSeconds(totalAnnotations == 0 ? 0D : ((double) totalTimeSpent / totalAnnotations))
                    .build());
        }

        return result;
    }

    @Transactional(readOnly = true)
    public List<SlaTrendPointResponse> getSlaTrend(Long projectId, Long userId, TrendPeriod period, int range) {
        verifyDashboardAccess(projectId, userId);

        int safeRange = normalizeRange(range);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = calculateStartDate(now, period, safeRange);
        LocalDate startDate = start.toLocalDate();
        LocalDate endDate = now.toLocalDate();

        List<AnnotatorTask> annotatorTasks = annotatorTaskRepository.findByProjectId(projectId);

        List<ReviewTask> reviewTasks = reviewTaskRepository.findByProjectId(projectId);

        Map<LocalDate, List<AnnotatorTask>> annotatorGrouped = annotatorTasks.stream()
            .filter(task -> isSlaEvaluable(task.getDueDate(), task.getCompletedAt(), now))
            .filter(task -> isSlaDateInRange(resolveSlaDate(task.getDueDate(), task.getCompletedAt()), startDate, endDate))
            .collect(Collectors.groupingBy(t -> bucketDate(resolveSlaDate(t.getDueDate(), t.getCompletedAt()), period)));

        Map<LocalDate, List<ReviewTask>> reviewerGrouped = reviewTasks.stream()
            .filter(task -> isSlaEvaluable(task.getDueDate(), task.getCompletedAt(), now))
            .filter(task -> isSlaDateInRange(resolveSlaDate(task.getDueDate(), task.getCompletedAt()), startDate, endDate))
            .collect(Collectors.groupingBy(t -> bucketDate(resolveSlaDate(t.getDueDate(), t.getCompletedAt()), period)));

        List<LocalDate> buckets = generateBuckets(start.toLocalDate(), now.toLocalDate(), period);
        List<SlaTrendPointResponse> result = new ArrayList<>();

        for (LocalDate bucket : buckets) {
            List<AnnotatorTask> bucketAnnotatorTasks = annotatorGrouped.getOrDefault(bucket, new ArrayList<>());
            List<ReviewTask> bucketReviewTasks = reviewerGrouped.getOrDefault(bucket, new ArrayList<>());

            long totalTasks = bucketAnnotatorTasks.size() + bucketReviewTasks.size();
            long onTimeTasks = bucketAnnotatorTasks.stream()
                .filter(task -> isOnTime(task.getDueDate(), task.getCompletedAt(), now))
                .count()
                + bucketReviewTasks.stream()
                    .filter(task -> isOnTime(task.getDueDate(), task.getCompletedAt(), now))
                    .count();
            long lateTasks = totalTasks - onTimeTasks;

            result.add(SlaTrendPointResponse.builder()
                    .periodLabel(formatPeriod(bucket, period))
                    .totalTasks(totalTasks)
                    .onTimeTasks(onTimeTasks)
                    .lateTasks(lateTasks)
                    .onTimeRate(percentage(onTimeTasks, totalTasks))
                    .build());
        }

        return result;
    }

    private QualityOverviewResponse getQualityOverviewInternal(Long projectId) {
        Map<Long, Review> latestReviewsByAnnotationId = getLatestReviewsByAnnotationId(projectId);

        long approvedCount = latestReviewsByAnnotationId.values().stream()
                .filter(r -> r.getStatus() == ReviewStatus.APPROVED)
                .count();
        long rejectedCount = latestReviewsByAnnotationId.values().stream()
                .filter(r -> r.getStatus() == ReviewStatus.REJECTED)
                .count();
        long totalReviewed = approvedCount + rejectedCount;

        return QualityOverviewResponse.builder()
                .totalReviewed(totalReviewed)
                .approvedCount(approvedCount)
                .rejectedCount(rejectedCount)
                .approvalRate(percentage(approvedCount, totalReviewed))
                .rejectionRate(percentage(rejectedCount, totalReviewed))
                .build();
    }

    private List<AnnotatorProductivityResponse> getAnnotatorProductivityInternal(Long projectId) {
        List<AnnotatorTask> annotatorTasks = annotatorTaskRepository.findByProjectId(projectId);
        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskProjectId(projectId);

        Map<Long, List<AnnotatorTask>> tasksByAnnotator = annotatorTasks.stream()
                .collect(Collectors.groupingBy(task -> task.getAnnotator().getId()));

        Map<Long, List<Annotation>> annotationsByAnnotator = annotations.stream()
                .collect(Collectors.groupingBy(annotation -> annotation.getAnnotator().getId()));

        Map<Long, User> annotatorMap = new HashMap<>();
        tasksByAnnotator.values().forEach(tasks -> {
            if (!tasks.isEmpty()) {
                annotatorMap.put(tasks.get(0).getAnnotator().getId(), tasks.get(0).getAnnotator());
            }
        });
        annotationsByAnnotator.values().forEach(annos -> {
            if (!annos.isEmpty()) {
                annotatorMap.put(annos.get(0).getAnnotator().getId(), annos.get(0).getAnnotator());
            }
        });

        List<AnnotatorProductivityResponse> result = new ArrayList<>();

        for (Map.Entry<Long, User> entry : annotatorMap.entrySet()) {
            Long annotatorId = entry.getKey();
            User annotator = entry.getValue();

            List<AnnotatorTask> userTasks = tasksByAnnotator.getOrDefault(annotatorId, new ArrayList<>());
            List<Annotation> userAnnotations = annotationsByAnnotator.getOrDefault(annotatorId, new ArrayList<>());

            long totalTasks = userTasks.size();
            long completedTasks = userTasks.stream().filter(this::isAnnotatorTaskCompleted).count();
            long totalAnnotations = userAnnotations.size();
            long totalTimeSpent = userAnnotations.stream()
                    .map(Annotation::getTimeSpentSeconds)
                    .filter(v -> v != null && v > 0)
                    .mapToLong(Integer::longValue)
                    .sum();

            double annotationsPerDay = calculateAnnotationsPerDay(userAnnotations);

            result.add(AnnotatorProductivityResponse.builder()
                    .annotatorId(annotatorId)
                    .annotatorName(annotator.getFullName())
                    .annotatorEmail(annotator.getEmail())
                    .totalTasks(totalTasks)
                    .completedTasks(completedTasks)
                    .totalAnnotations(totalAnnotations)
                    .totalTimeSpentSeconds(totalTimeSpent)
                    .avgTimePerAnnotationSeconds(totalAnnotations == 0 ? 0D : ((double) totalTimeSpent / totalAnnotations))
                    .annotationsPerDay(annotationsPerDay)
                    .taskCompletionRate(percentage(completedTasks, totalTasks))
                    .build());
        }

        return result.stream()
                .sorted(Comparator
                        .comparingLong(AnnotatorProductivityResponse::getTotalAnnotations)
                        .reversed()
                        .thenComparing(AnnotatorProductivityResponse::getAnnotatorName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .collect(Collectors.toList());
    }

    private TeamProductivityResponse getTeamProductivityInternal(Long projectId) {
        List<AnnotatorProductivityResponse> annotatorMetrics = getAnnotatorProductivityInternal(projectId);

        long totalAnnotators = annotatorMetrics.size();
        long totalTasks = annotatorMetrics.stream().mapToLong(AnnotatorProductivityResponse::getTotalTasks).sum();
        long completedTasks = annotatorMetrics.stream().mapToLong(AnnotatorProductivityResponse::getCompletedTasks).sum();
        long totalAnnotations = annotatorMetrics.stream().mapToLong(AnnotatorProductivityResponse::getTotalAnnotations).sum();
        long totalTimeSpent = annotatorMetrics.stream().mapToLong(AnnotatorProductivityResponse::getTotalTimeSpentSeconds).sum();

        List<Annotation> annotations = annotationRepository.findByAnnotatorTaskProjectId(projectId);

        return TeamProductivityResponse.builder()
                .totalAnnotators(totalAnnotators)
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .totalAnnotations(totalAnnotations)
                .totalTimeSpentSeconds(totalTimeSpent)
                .avgTimePerAnnotationSeconds(totalAnnotations == 0 ? 0D : ((double) totalTimeSpent / totalAnnotations))
                .annotationsPerDay(calculateAnnotationsPerDay(annotations))
                .taskCompletionRate(percentage(completedTasks, totalTasks))
                .build();
    }

    private SlaComplianceResponse getSlaComplianceInternal(Long projectId) {
        List<AnnotatorTask> annotatorTasks = annotatorTaskRepository.findByProjectId(projectId);
        List<ReviewTask> reviewTasks = reviewTaskRepository.findByProjectId(projectId);

        List<SlaUserComplianceResponse> annotatorSla = buildAnnotatorSla(annotatorTasks);
        List<SlaUserComplianceResponse> reviewerSla = buildReviewerSla(reviewTasks);

        long totalTasks = annotatorSla.stream().mapToLong(SlaUserComplianceResponse::getTotalTasks).sum()
                + reviewerSla.stream().mapToLong(SlaUserComplianceResponse::getTotalTasks).sum();
        long onTimeTasks = annotatorSla.stream().mapToLong(SlaUserComplianceResponse::getOnTimeTasks).sum()
                + reviewerSla.stream().mapToLong(SlaUserComplianceResponse::getOnTimeTasks).sum();
        long lateTasks = annotatorSla.stream().mapToLong(SlaUserComplianceResponse::getLateTasks).sum()
                + reviewerSla.stream().mapToLong(SlaUserComplianceResponse::getLateTasks).sum();

        return SlaComplianceResponse.builder()
                .totalTasks(totalTasks)
                .onTimeTasks(onTimeTasks)
                .lateTasks(lateTasks)
                .onTimeRate(percentage(onTimeTasks, totalTasks))
                .lateRate(percentage(lateTasks, totalTasks))
                .annotatorSla(annotatorSla)
                .reviewerSla(reviewerSla)
                .build();
    }

    private List<SlaUserComplianceResponse> buildAnnotatorSla(List<AnnotatorTask> tasks) {
        Map<Long, List<AnnotatorTask>> tasksByUser = tasks.stream()
                .collect(Collectors.groupingBy(task -> task.getAnnotator().getId()));

        List<SlaUserComplianceResponse> result = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (Map.Entry<Long, List<AnnotatorTask>> entry : tasksByUser.entrySet()) {
            List<AnnotatorTask> userTasks = entry.getValue();
            if (userTasks.isEmpty()) {
                continue;
            }

            long onTime = 0L;
            long late = 0L;
            long total = 0L;

            for (AnnotatorTask task : userTasks) {
                if (!isSlaEvaluable(task.getDueDate(), task.getCompletedAt(), now)) {
                    continue;
                }
                total++;
                if (isOnTime(task.getDueDate(), task.getCompletedAt(), now)) {
                    onTime++;
                } else {
                    late++;
                }
            }

            User user = userTasks.get(0).getAnnotator();
            result.add(SlaUserComplianceResponse.builder()
                    .userId(user.getId())
                    .userName(user.getFullName())
                    .userEmail(user.getEmail())
                    .totalTasks(total)
                    .onTimeTasks(onTime)
                    .lateTasks(late)
                    .onTimeRate(percentage(onTime, total))
                    .lateRate(percentage(late, total))
                    .build());
        }

        return result.stream()
                .sorted(Comparator.comparingLong(SlaUserComplianceResponse::getTotalTasks).reversed())
                .collect(Collectors.toList());
    }

    private List<SlaUserComplianceResponse> buildReviewerSla(List<ReviewTask> tasks) {
        Map<Long, List<ReviewTask>> tasksByUser = tasks.stream()
                .collect(Collectors.groupingBy(task -> task.getReviewer().getId()));

        List<SlaUserComplianceResponse> result = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (Map.Entry<Long, List<ReviewTask>> entry : tasksByUser.entrySet()) {
            List<ReviewTask> userTasks = entry.getValue();
            if (userTasks.isEmpty()) {
                continue;
            }

            long onTime = 0L;
            long late = 0L;
            long total = 0L;

            for (ReviewTask task : userTasks) {
                if (!isSlaEvaluable(task.getDueDate(), task.getCompletedAt(), now)) {
                    continue;
                }
                total++;
                if (isOnTime(task.getDueDate(), task.getCompletedAt(), now)) {
                    onTime++;
                } else {
                    late++;
                }
            }

            User user = userTasks.get(0).getReviewer();
            result.add(SlaUserComplianceResponse.builder()
                    .userId(user.getId())
                    .userName(user.getFullName())
                    .userEmail(user.getEmail())
                    .totalTasks(total)
                    .onTimeTasks(onTime)
                    .lateTasks(late)
                    .onTimeRate(percentage(onTime, total))
                    .lateRate(percentage(late, total))
                    .build());
        }

        return result.stream()
                .sorted(Comparator.comparingLong(SlaUserComplianceResponse::getTotalTasks).reversed())
                .collect(Collectors.toList());
    }

    private Map<Long, Review> getLatestReviewsByAnnotationId(Long projectId) {
        List<Review> reviews = reviewRepository.findByAnnotationAnnotatorTaskProjectId(projectId);

        return reviews.stream().collect(Collectors.toMap(
                review -> review.getAnnotation().getId(),
                Function.identity(),
                (r1, r2) -> {
                    LocalDateTime t1 = r1.getReviewedAt();
                    LocalDateTime t2 = r2.getReviewedAt();
                    if (t1 == null) {
                        return r2;
                    }
                    if (t2 == null) {
                        return r1;
                    }
                    return t1.isAfter(t2) ? r1 : r2;
                }
        ));
    }

    private Project verifyDashboardAccess(Long projectId, Long userId) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

        if (isAdmin(userId)) {
            return project;
        }

        if (project.getManager() != null && project.getManager().getId().equals(userId)) {
            return project;
        }

        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new IllegalArgumentException("You do not have access to this project dashboard"));

        if (!Boolean.TRUE.equals(member.getIsActive())) {
            throw new IllegalArgumentException("Your project membership is not active");
        }

        if (member.getProjectRole() != ProjectRole.MANAGER) {
            throw new IllegalArgumentException("Only manager can access this dashboard");
        }

        return project;
    }

    private boolean isAdmin(Long userId) {
        return userRepository.findById(userId)
                .map(u -> u.getRole() != null && "ADMIN".equalsIgnoreCase(u.getRole().getName()))
                .orElse(false);
    }

    private boolean isAnnotatorTaskCompleted(AnnotatorTask task) {
        if (task.getCompletedAt() != null) {
            return true;
        }
        return task.getStatus() == AnnotatorTaskStatus.SUBMITTED
                || task.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED
                || task.getStatus() == AnnotatorTaskStatus.ARCHIVED;
    }

    private boolean isSlaEvaluable(LocalDateTime dueDate, LocalDateTime completedAt, LocalDateTime now) {
        if (dueDate == null) {
            return completedAt != null;
        }
        return completedAt != null || dueDate.isBefore(now);
    }

    private boolean isOnTime(LocalDateTime dueDate, LocalDateTime completedAt, LocalDateTime now) {
        if (dueDate == null) {
            return completedAt != null;
        }

        LocalDateTime compared = completedAt != null ? completedAt : now;
        return !compared.isAfter(dueDate);
    }

    private LocalDate resolveSlaDate(LocalDateTime dueDate, LocalDateTime completedAt) {
        LocalDateTime referenceDate = completedAt != null ? completedAt : dueDate;
        return referenceDate != null ? referenceDate.toLocalDate() : null;
    }

    private boolean isSlaDateInRange(LocalDate date, LocalDate startDate, LocalDate endDate) {
        return date != null && !date.isBefore(startDate) && !date.isAfter(endDate);
    }

    private double calculateAnnotationsPerDay(List<Annotation> annotations) {
        if (annotations == null || annotations.isEmpty()) {
            return 0D;
        }

        LocalDate minDate = annotations.stream()
                .map(Annotation::getCreatedAt)
                .filter(v -> v != null)
                .min(LocalDateTime::compareTo)
                .map(LocalDateTime::toLocalDate)
                .orElse(LocalDate.now());

        LocalDate maxDate = annotations.stream()
                .map(Annotation::getCreatedAt)
                .filter(v -> v != null)
                .max(LocalDateTime::compareTo)
                .map(LocalDateTime::toLocalDate)
                .orElse(minDate);

        long activeDays = Math.max(1, java.time.temporal.ChronoUnit.DAYS.between(minDate, maxDate) + 1);
        return (double) annotations.size() / activeDays;
    }

    private double percentage(long numerator, long denominator) {
        if (denominator <= 0) {
            return 0D;
        }
        return ((double) numerator * 100D) / denominator;
    }

    private int normalizeRange(int range) {
        if (range <= 0) {
            return 30;
        }
        return Math.min(range, 365);
    }

    private LocalDateTime calculateStartDate(LocalDateTime now, TrendPeriod period, int range) {
        switch (period) {
            case DAY:
                return now.minusDays(range - 1L);
            case WEEK:
                return now.minusWeeks(range - 1L)
                        .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTH:
                return now.minusMonths(range - 1L)
                        .withDayOfMonth(1);
            default:
                return now.minusDays(29);
        }
    }

    private LocalDate bucketDate(LocalDate date, TrendPeriod period) {
        switch (period) {
            case DAY:
                return date;
            case WEEK:
                return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTH:
                return date.withDayOfMonth(1);
            default:
                return date;
        }
    }

    private List<LocalDate> generateBuckets(LocalDate start, LocalDate end, TrendPeriod period) {
        LocalDate normalizedStart = bucketDate(start, period);
        LocalDate normalizedEnd = bucketDate(end, period);

        List<LocalDate> buckets = new ArrayList<>();
        LocalDate current = normalizedStart;

        while (!current.isAfter(normalizedEnd)) {
            buckets.add(current);
            switch (period) {
                case DAY:
                    current = current.plusDays(1);
                    break;
                case WEEK:
                    current = current.plusWeeks(1);
                    break;
                case MONTH:
                    current = current.plusMonths(1);
                    break;
                default:
                    current = current.plusDays(1);
            }
        }

        return buckets;
    }

    private String formatPeriod(LocalDate date, TrendPeriod period) {
        switch (period) {
            case DAY:
                return date.format(DateTimeFormatter.ISO_LOCAL_DATE);
            case WEEK:
                return date.format(DateTimeFormatter.ISO_LOCAL_DATE);
            case MONTH:
                return date.format(DateTimeFormatter.ofPattern("yyyy-MM"));
            default:
                return date.format(DateTimeFormatter.ISO_LOCAL_DATE);
        }
    }
}
