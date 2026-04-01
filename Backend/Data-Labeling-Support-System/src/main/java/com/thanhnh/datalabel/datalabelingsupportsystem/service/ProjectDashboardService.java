package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectDashboardService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;
    private final DataItemRepository dataItemRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getSummary(Long projectId) {
        Project project = requireProject(projectId);
        List<AnnotatorTask> tasks = activeTasks(projectId);
        List<ProjectMember> members = projectMemberRepository.findByProjectIdAndIsActiveTrue(projectId);

        long totalTasks = tasks.size();
        long completedTasks = tasks.stream()
                .filter(t -> t.getStatus() == AnnotatorTaskStatus.SUBMITTED
                        || t.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED)
                .count();
        long inProgressTasks = tasks.stream()
                .filter(t -> t.getStatus() == AnnotatorTaskStatus.ASSIGNED
                        || t.getStatus() == AnnotatorTaskStatus.IN_PROGRESS
                        || t.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED)
                .count();
        long pendingReviewTasks = tasks.stream()
                .filter(t -> t.getStatus() == AnnotatorTaskStatus.SUBMITTED
                        || t.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED)
                .count();

        long totalDataItems = 0;
        long totalAnnotatedItems = 0;
        for (AnnotatorTask task : tasks) {
            long taskTotalItems = dataItemRepository.countByDatasetIdAndIsDeletedFalse(task.getDataset().getId());
            long taskAnnotatedItems = annotationRepository.countByAnnotatorTaskId(task.getId());
            totalDataItems += taskTotalItems;
            totalAnnotatedItems += Math.min(taskAnnotatedItems, taskTotalItems);
        }

        long annotatorCount = members.stream().filter(m -> m.getProjectRole() == ProjectRole.ANNOTATOR).count();
        long reviewerCount = members.stream().filter(m -> m.getProjectRole() == ProjectRole.REVIEWER).count();

        double taskProgressRate = totalTasks > 0 ? (completedTasks * 100.0 / totalTasks) : 0.0;
        double annotationProgressRate = totalDataItems > 0 ? (totalAnnotatedItems * 100.0 / totalDataItems) : 0.0;

        Map<String, Object> data = new HashMap<>();
        data.put("projectId", project.getId());
        data.put("projectName", project.getName());
        data.put("status", project.getStatus());
        data.put("totalTasks", totalTasks);
        data.put("completedTasks", completedTasks);
        data.put("inProgressTasks", inProgressTasks);
        data.put("pendingReviewTasks", pendingReviewTasks);
        data.put("totalDataItems", totalDataItems);
        data.put("annotatedItems", totalAnnotatedItems);
        data.put("taskProgressRate", round2(taskProgressRate));
        data.put("annotationProgressRate", round2(annotationProgressRate));
        data.put("totalMembers", members.size());
        data.put("annotatorCount", annotatorCount);
        data.put("reviewerCount", reviewerCount);
        return data;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getQualityOverview(Long projectId) {
        requireProject(projectId);
        List<Annotation> annotations = activeTasks(projectId).stream()
                .flatMap(task -> annotationRepository.findByAnnotatorTaskId(task.getId()).stream())
                .collect(Collectors.toList());

        long totalAnnotations = annotations.size();
        long approved = 0;
        long rejected = 0;
        long reviewed = 0;

        for (Annotation annotation : annotations) {
            Review latestReview = latestReview(annotation.getId());
            if (latestReview == null) {
                continue;
            }
            reviewed++;
            if (latestReview.getStatus() == ReviewStatus.APPROVED) {
                approved++;
            } else if (latestReview.getStatus() == ReviewStatus.REJECTED) {
                rejected++;
            }
        }

        long pendingReview = Math.max(0, totalAnnotations - reviewed);
        double reviewCompletionRate = totalAnnotations > 0 ? (reviewed * 100.0 / totalAnnotations) : 0.0;
        double approvalRate = reviewed > 0 ? (approved * 100.0 / reviewed) : 0.0;
        double rejectionRate = reviewed > 0 ? (rejected * 100.0 / reviewed) : 0.0;

        Map<String, Object> data = new HashMap<>();
        data.put("projectId", projectId);
        data.put("totalAnnotations", totalAnnotations);
        data.put("reviewedAnnotations", reviewed);
        data.put("pendingReview", pendingReview);
        data.put("approved", approved);
        data.put("rejected", rejected);
        data.put("reviewCompletionRate", round2(reviewCompletionRate));
        data.put("approvalRate", round2(approvalRate));
        data.put("rejectionRate", round2(rejectionRate));
        return data;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTeamProductivity(Long projectId) {
        requireProject(projectId);
        List<ProjectMember> members = projectMemberRepository.findByProjectIdAndIsActiveTrue(projectId);
        List<AnnotatorTask> tasks = activeTasks(projectId);

        Map<Long, List<AnnotatorTask>> tasksByAnnotator = tasks.stream()
                .collect(Collectors.groupingBy(task -> task.getAnnotator().getId()));

        List<Map<String, Object>> team = new ArrayList<>();

        for (ProjectMember member : members) {
            Map<String, Object> row = new HashMap<>();
            row.put("userId", member.getUser().getId());
            row.put("name", member.getUser().getFullName());
            row.put("username", member.getUser().getUsername());
            row.put("role", member.getProjectRole().name());

            if (member.getProjectRole() == ProjectRole.ANNOTATOR) {
                List<AnnotatorTask> userTasks = tasksByAnnotator.getOrDefault(member.getUser().getId(), List.of());
                long assignedTasks = userTasks.size();
                long completedTasks = userTasks.stream()
                        .filter(t -> t.getStatus() == AnnotatorTaskStatus.SUBMITTED
                                || t.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED)
                        .count();
                long annotations = userTasks.stream()
                        .mapToLong(task -> annotationRepository.countByAnnotatorTaskId(task.getId()))
                        .sum();
                double completionRate = assignedTasks > 0 ? (completedTasks * 100.0 / assignedTasks) : 0.0;

                row.put("assignedTasks", assignedTasks);
                row.put("completedTasks", completedTasks);
                row.put("annotations", annotations);
                row.put("completionRate", round2(completionRate));
            } else if (member.getProjectRole() == ProjectRole.REVIEWER) {
                List<Review> userReviewsInProject = reviewRepository.findByReviewerId(member.getUser().getId()).stream()
                        .filter(review -> review.getAnnotation().getAnnotatorTask().getProject().getId().equals(projectId))
                        .collect(Collectors.toList());
                long reviewsCompleted = userReviewsInProject.size();
                long approved = userReviewsInProject.stream()
                        .filter(review -> review.getStatus() == ReviewStatus.APPROVED)
                        .count();
                long rejected = userReviewsInProject.stream()
                        .filter(review -> review.getStatus() == ReviewStatus.REJECTED)
                        .count();
                double approvalRate = reviewsCompleted > 0 ? (approved * 100.0 / reviewsCompleted) : 0.0;

                row.put("reviewsCompleted", reviewsCompleted);
                row.put("approved", approved);
                row.put("rejected", rejected);
                row.put("approvalRate", round2(approvalRate));
            }

            team.add(row);
        }

        Map<String, Object> data = new HashMap<>();
        data.put("projectId", projectId);
        data.put("team", team);
        data.put("memberCount", members.size());
        data.put("annotatorCount", members.stream().filter(m -> m.getProjectRole() == ProjectRole.ANNOTATOR).count());
        data.put("reviewerCount", members.stream().filter(m -> m.getProjectRole() == ProjectRole.REVIEWER).count());
        return data;
    }

    private List<AnnotatorTask> activeTasks(Long projectId) {
        return annotatorTaskRepository.findByProjectId(projectId).stream()
                .filter(task -> task.getStatus() != AnnotatorTaskStatus.DELETED)
                .collect(Collectors.toList());
    }

    private Project requireProject(Long projectId) {
        return projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
    }

    private Review latestReview(Long annotationId) {
        return reviewRepository.findByAnnotationId(annotationId)
                .stream()
                .max((a, b) -> a.getReviewedAt().compareTo(b.getReviewedAt()))
                .orElse(null);
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}