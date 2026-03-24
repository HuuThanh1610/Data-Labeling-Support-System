package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationDataItemResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationOptionResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationOverviewResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationSelectionRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationSubmitRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.finalization.ProjectFinalizationSubmitResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.BadRequestException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationConsensus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationConsensusRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjectFinalizationService {

    private final ProjectRepository projectRepository;
    private final DataItemRepository dataItemRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final AnnotationConsensusRepository consensusRepository;
    private final ProjectService projectService;

    @Transactional(readOnly = true)
    public ProjectFinalizationOverviewResponse getFinalizationOverview(Long projectId) {
        FinalizationContext context = buildContext(projectId);
        return mapOverview(context);
    }

    @Transactional
    public ProjectFinalizationSubmitResponse submitFinalization(
            Long projectId,
            ProjectFinalizationSubmitRequest request) {
        if (consensusRepository.existsByProjectId(projectId)) {
            throw new BadRequestException("This project was already finalized. Save is allowed only once.");
        }

        FinalizationContext context = buildContext(projectId);
        if (!context.readyForFinalization()) {
            throw new BadRequestException(
                    "Project is not ready for finalization. All review tasks must be COMPLETED.");
        }

        Map<Long, Long> selectedAnnotationByDataItem = normalizeSelections(request);
        validateSelectedDataItemIds(selectedAnnotationByDataItem, context);

        LocalDateTime finalizedAt = LocalDateTime.now();
        List<AnnotationConsensus> consensusRows = new ArrayList<>();
        long nullConsensusCount = 0L;

        for (FinalizationItemContext itemContext : context.items()) {
            Long selectedAnnotationId = selectedAnnotationByDataItem.get(itemContext.dataItem().getId());

            if (Boolean.TRUE.equals(itemContext.requiresSelection()) && selectedAnnotationId == null) {
                throw new BadRequestException(
                        "Data item " + itemContext.dataItem().getId() + " requires selecting exactly one approved option.");
            }

            if (selectedAnnotationId != null) {
                ApprovedOption option = itemContext.optionsByAnnotationId().get(selectedAnnotationId);
                if (option == null) {
                    throw new BadRequestException(
                            "Annotation " + selectedAnnotationId
                                    + " is not a valid approved option for data item "
                                    + itemContext.dataItem().getId());
                }

                AnnotationConsensus selectedConsensus = new AnnotationConsensus();
                selectedConsensus.setDataItem(itemContext.dataItem());
                selectedConsensus.setAnnotatorTask(option.annotation().getAnnotatorTask());
                selectedConsensus.setFinalResult(option.annotation().getResultData());
                selectedConsensus.setApproveRate(option.approveRate());
                selectedConsensus.setIsAccepted(Boolean.TRUE);
                selectedConsensus.setDecidedAt(finalizedAt);
                consensusRows.add(selectedConsensus);
                continue;
            }

            Long representativeTaskId = itemContext.representativeAnnotatorTaskId();
            AnnotatorTask representativeTask = context.annotatorTaskById().get(representativeTaskId);
            if (representativeTask == null) {
                throw new BadRequestException(
                        "No annotator task can represent data item " + itemContext.dataItem().getId()
                                + " for null consensus creation.");
            }

            AnnotationConsensus nullConsensus = new AnnotationConsensus();
            nullConsensus.setDataItem(itemContext.dataItem());
            nullConsensus.setAnnotatorTask(representativeTask);
            nullConsensus.setFinalResult(null);
            nullConsensus.setApproveRate(null);
            nullConsensus.setIsAccepted(null);
            nullConsensus.setDecidedAt(finalizedAt);
            consensusRows.add(nullConsensus);
            nullConsensusCount += 1;
        }

        consensusRepository.saveAll(consensusRows);

        Project project = context.project();
        if (project.getStatus() != ProjectStatus.ARCHIVED) {
            ProjectStatus oldStatus = project.getStatus();
            projectService.handleProjectStatusChange(projectId, oldStatus, ProjectStatus.ARCHIVED);
            project.setStatus(ProjectStatus.ARCHIVED);
            projectRepository.save(project);
        }

        log.info("Project {} finalized with {} consensus rows ({} null rows)",
                projectId, consensusRows.size(), nullConsensusCount);

        return ProjectFinalizationSubmitResponse.builder()
                .projectId(projectId)
                .consensusCreated((long) consensusRows.size())
                .nullConsensusCreated(nullConsensusCount)
                .projectStatus(ProjectStatus.ARCHIVED.name())
                .finalizedAt(finalizedAt)
                .build();
    }

    private void validateSelectedDataItemIds(Map<Long, Long> selectedAnnotationByDataItem, FinalizationContext context) {
        Set<Long> validDataItemIds = context.items().stream()
                .map(item -> item.dataItem().getId())
                .collect(Collectors.toSet());

        List<Long> unknownDataItemIds = selectedAnnotationByDataItem.keySet().stream()
                .filter(dataItemId -> !validDataItemIds.contains(dataItemId))
                .collect(Collectors.toList());

        if (!unknownDataItemIds.isEmpty()) {
            throw new BadRequestException("Some selected dataItemIds are not part of this project: " + unknownDataItemIds);
        }
    }

    private Map<Long, Long> normalizeSelections(ProjectFinalizationSubmitRequest request) {
        if (request == null || request.getSelections() == null || request.getSelections().isEmpty()) {
            return Collections.emptyMap();
        }

        Map<Long, Long> selectionMap = new LinkedHashMap<>();
        for (ProjectFinalizationSelectionRequest selection : request.getSelections()) {
            if (selection == null || selection.getDataItemId() == null) {
                continue;
            }
            if (selectionMap.containsKey(selection.getDataItemId())) {
                throw new BadRequestException(
                        "Duplicate selection for data item " + selection.getDataItemId());
            }
            selectionMap.put(selection.getDataItemId(), selection.getAnnotationId());
        }
        return selectionMap;
    }

    private ProjectFinalizationOverviewResponse mapOverview(FinalizationContext context) {
        List<ProjectFinalizationDataItemResponse> itemResponses = context.items().stream()
                .map(this::mapItemResponse)
                .collect(Collectors.toList());

        return ProjectFinalizationOverviewResponse.builder()
                .projectId(context.project().getId())
                .projectName(context.project().getName())
                .projectStatus(context.project().getStatus().name())
                .readyForFinalization(context.readyForFinalization())
                .alreadyFinalized(context.alreadyFinalized())
                .totalReviewTasks((long) context.reviewTasks().size())
                .completedReviewTasks(context.completedReviewTaskCount())
                .totalDataItems((long) context.items().size())
                .totalApprovedOptions(context.totalApprovedOptions())
                .items(itemResponses)
                .build();
    }

    private ProjectFinalizationDataItemResponse mapItemResponse(FinalizationItemContext itemContext) {
        List<ProjectFinalizationOptionResponse> optionResponses = itemContext.approvedOptions().stream()
                .map(this::mapOptionResponse)
                .collect(Collectors.toList());

        DataItem dataItem = itemContext.dataItem();
        Dataset dataset = dataItem.getDataset();

        return ProjectFinalizationDataItemResponse.builder()
                .dataItemId(dataItem.getId())
                .fileName(dataItem.getFileName())
                .fileUrl(dataItem.getFileUrl())
                .datasetId(dataset != null ? dataset.getId() : null)
                .datasetName(dataset != null ? dataset.getName() : null)
                .requiresSelection(itemContext.requiresSelection())
                .approvedOptionCount((long) optionResponses.size())
                .representativeAnnotatorTaskId(itemContext.representativeAnnotatorTaskId())
                .approvedOptions(optionResponses)
                .build();
    }

    private ProjectFinalizationOptionResponse mapOptionResponse(ApprovedOption option) {
        Annotation annotation = option.annotation();
        Review latestReview = option.latestReview();
        return ProjectFinalizationOptionResponse.builder()
                .annotationId(annotation.getId())
                .annotatorTaskId(annotation.getAnnotatorTask().getId())
                .annotatorId(annotation.getAnnotator().getId())
                .annotatorName(annotation.getAnnotator().getFullName())
                .resultData(annotation.getResultData())
                .latestReviewId(latestReview != null ? latestReview.getId() : null)
                .latestReviewedAt(latestReview != null ? latestReview.getReviewedAt() : null)
                .build();
    }

    private FinalizationContext buildContext(Long projectId) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        List<ReviewTask> reviewTasks = reviewTaskRepository.findByProjectId(projectId);
        long completedReviewTaskCount = reviewTasks.stream()
                .filter(task -> task.getStatus() == ReviewTaskStatus.COMPLETED)
                .count();
        boolean readyForFinalization = !reviewTasks.isEmpty() && completedReviewTaskCount == reviewTasks.size();

        List<DataItem> dataItems = resolveProjectDataItems(project);
        List<Long> dataItemIds = dataItems.stream()
                .map(DataItem::getId)
                .collect(Collectors.toList());

        List<AnnotatorTask> projectTasks = annotatorTaskRepository.findByProjectId(projectId);
        Map<Long, AnnotatorTask> annotatorTaskById = projectTasks.stream()
                .collect(Collectors.toMap(AnnotatorTask::getId, task -> task, (left, right) -> left, LinkedHashMap::new));
        Map<Long, List<AnnotatorTask>> tasksByDataset = projectTasks.stream()
                .filter(task -> task.getDataset() != null)
                .collect(Collectors.groupingBy(
                        task -> task.getDataset().getId(),
                        Collectors.collectingAndThen(Collectors.toList(), list -> {
                            list.sort(Comparator.comparing(AnnotatorTask::getId));
                            return list;
                        })));

        List<Annotation> annotations = dataItemIds.isEmpty()
                ? Collections.emptyList()
                : annotationRepository.findByProjectIdAndDataItemIds(projectId, dataItemIds);

        Map<Long, Review> latestReviewByAnnotationId = resolveLatestReviewByAnnotation(annotations);
        Map<Long, Float> approveRateByAnnotationId = resolveApproveRateByAnnotation(annotations);

        Map<Long, List<ApprovedOption>> approvedOptionsByDataItem = new HashMap<>();
        for (Annotation annotation : annotations) {
            Review latestReview = latestReviewByAnnotationId.get(annotation.getId());
            if (latestReview == null || latestReview.getStatus() != ReviewStatus.APPROVED) {
                continue;
            }

            approvedOptionsByDataItem
                    .computeIfAbsent(annotation.getDataItem().getId(), ignored -> new ArrayList<>())
                .add(new ApprovedOption(annotation, latestReview, approveRateByAnnotationId.get(annotation.getId())));
        }

        long totalApprovedOptions = 0L;
        List<FinalizationItemContext> itemContexts = new ArrayList<>();

        for (DataItem dataItem : dataItems) {
            List<ApprovedOption> approvedOptions = new ArrayList<>(
                    approvedOptionsByDataItem.getOrDefault(dataItem.getId(), Collections.emptyList()));
            approvedOptions.sort(Comparator
                    .comparing((ApprovedOption option) -> option.annotation().getAnnotatorTask().getId())
                    .thenComparing(option -> option.annotation().getId()));

            totalApprovedOptions += approvedOptions.size();

            Set<Long> distinctAnnotatorIds = approvedOptions.stream()
                    .map(option -> option.annotation().getAnnotator().getId())
                    .filter(Objects::nonNull)
                    .collect(Collectors.toCollection(HashSet::new));
            boolean requiresSelection = distinctAnnotatorIds.size() > 1;

            Long representativeTaskId = resolveRepresentativeTaskId(dataItem, approvedOptions, tasksByDataset);

            Map<Long, ApprovedOption> optionsByAnnotationId = approvedOptions.stream()
                    .collect(Collectors.toMap(option -> option.annotation().getId(), option -> option));

            itemContexts.add(new FinalizationItemContext(
                    dataItem,
                    requiresSelection,
                    representativeTaskId,
                    approvedOptions,
                    optionsByAnnotationId));
        }

        boolean alreadyFinalized = consensusRepository.existsByProjectId(projectId);

        return new FinalizationContext(
                project,
                readyForFinalization,
                alreadyFinalized,
                completedReviewTaskCount,
                totalApprovedOptions,
                reviewTasks,
                annotatorTaskById,
                itemContexts);
    }

    private Long resolveRepresentativeTaskId(
            DataItem dataItem,
            List<ApprovedOption> approvedOptions,
            Map<Long, List<AnnotatorTask>> tasksByDataset) {
        if (!approvedOptions.isEmpty()) {
            return approvedOptions.get(0).annotation().getAnnotatorTask().getId();
        }

        Long datasetId = dataItem.getDataset() != null ? dataItem.getDataset().getId() : null;
        if (datasetId == null) {
            return null;
        }

        List<AnnotatorTask> datasetTasks = tasksByDataset.getOrDefault(datasetId, Collections.emptyList());
        if (datasetTasks.isEmpty()) {
            return null;
        }
        return datasetTasks.get(0).getId();
    }

    private Map<Long, Review> resolveLatestReviewByAnnotation(List<Annotation> annotations) {
        List<Long> annotationIds = annotations.stream()
                .map(Annotation::getId)
                .collect(Collectors.toList());
        if (annotationIds.isEmpty()) {
            return Collections.emptyMap();
        }

        List<Review> reviews = reviewRepository.findByAnnotationIdIn(annotationIds);
        Map<Long, Review> latestReviewByAnnotationId = new HashMap<>();
        for (Review review : reviews) {
            Long annotationId = review.getAnnotation() != null ? review.getAnnotation().getId() : null;
            if (annotationId == null) {
                continue;
            }

            Review existingReview = latestReviewByAnnotationId.get(annotationId);
            if (existingReview == null || isLaterReview(review, existingReview)) {
                latestReviewByAnnotationId.put(annotationId, review);
            }
        }
        return latestReviewByAnnotationId;
    }

    private Map<Long, Float> resolveApproveRateByAnnotation(List<Annotation> annotations) {
        List<Long> annotationIds = annotations.stream()
                .map(Annotation::getId)
                .collect(Collectors.toList());
        if (annotationIds.isEmpty()) {
            return Collections.emptyMap();
        }

        List<Review> reviews = reviewRepository.findByAnnotationIdIn(annotationIds);
        Map<Long, Map<Long, Review>> latestReviewByAnnotationByReviewer = new HashMap<>();
        for (Review review : reviews) {
            Long annotationId = review.getAnnotation() != null ? review.getAnnotation().getId() : null;
            Long reviewerId = review.getReviewer() != null ? review.getReviewer().getId() : null;
            if (annotationId == null || reviewerId == null) {
                continue;
            }

            Map<Long, Review> latestByReviewer = latestReviewByAnnotationByReviewer
                    .computeIfAbsent(annotationId, ignored -> new HashMap<>());

            Review existingReview = latestByReviewer.get(reviewerId);
            if (existingReview == null || isLaterReview(review, existingReview)) {
                latestByReviewer.put(reviewerId, review);
            }
        }

        Map<Long, Float> approveRateByAnnotationId = new HashMap<>();
        for (Map.Entry<Long, Map<Long, Review>> entry : latestReviewByAnnotationByReviewer.entrySet()) {
            long totalReviewerCount = entry.getValue().size();
            if (totalReviewerCount == 0) {
                continue;
            }

            long approvedReviewerCount = entry.getValue().values().stream()
                    .filter(review -> review.getStatus() == ReviewStatus.APPROVED)
                    .count();

            float approveRate = (float) approvedReviewerCount / totalReviewerCount;
            approveRateByAnnotationId.put(entry.getKey(), approveRate);
        }

        return approveRateByAnnotationId;
    }

    private boolean isLaterReview(Review candidate, Review existing) {
        LocalDateTime candidateTime = candidate.getReviewedAt();
        LocalDateTime existingTime = existing.getReviewedAt();
        if (existingTime == null) {
            return true;
        }
        if (candidateTime == null) {
            return false;
        }
        if (candidateTime.isAfter(existingTime)) {
            return true;
        }
        if (candidateTime.isEqual(existingTime)) {
            long candidateId = candidate.getId() != null ? candidate.getId() : 0L;
            long existingId = existing.getId() != null ? existing.getId() : 0L;
            return candidateId > existingId;
        }
        return false;
    }

    private List<DataItem> resolveProjectDataItems(Project project) {
        List<Dataset> activeDatasets = project.getDatasets().stream()
                .filter(dataset -> !Boolean.TRUE.equals(dataset.getIsDeleted()))
                .sorted(Comparator.comparing(Dataset::getId))
                .collect(Collectors.toList());

        List<DataItem> dataItems = new ArrayList<>();
        for (Dataset dataset : activeDatasets) {
            List<DataItem> datasetItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId());
            datasetItems.sort(Comparator.comparing(DataItem::getId));
            dataItems.addAll(datasetItems);
        }
        return dataItems;
    }

    private record ApprovedOption(Annotation annotation, Review latestReview, Float approveRate) {
    }

    private record FinalizationItemContext(
            DataItem dataItem,
            Boolean requiresSelection,
            Long representativeAnnotatorTaskId,
            List<ApprovedOption> approvedOptions,
            Map<Long, ApprovedOption> optionsByAnnotationId) {
    }

    private record FinalizationContext(
            Project project,
            boolean readyForFinalization,
            boolean alreadyFinalized,
            long completedReviewTaskCount,
            long totalApprovedOptions,
            List<ReviewTask> reviewTasks,
            Map<Long, AnnotatorTask> annotatorTaskById,
            List<FinalizationItemContext> items) {
    }
}
