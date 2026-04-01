package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.UpdateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.UpdateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaWithLabelsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CreateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.MemberRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectMemberRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectMemberResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.UpdateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationConsensus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelingGuideline;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationConsensusRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelingGuidelineRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final LabelRepository labelRepository;
    private final LabelSchemaRepository labelSchemaRepository;
    private final LabelingGuidelineRepository guidelineRepository;
    private final DatasetRepository datasetRepository;
    private final DatasetService datasetService;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final AnnotationConsensusRepository consensusRepository;
    private final DataItemRepository dataItemRepository;
    private final NotificationService notificationService;

    @Value("${app.consensus.archive-validation-mode:warning}")
    private String consensusArchiveValidationMode;

    @Value("${app.timezone:Asia/Ho_Chi_Minh}")
    private String appTimeZone;

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest request) {
        // Validate dates
        validateProjectDates(request.getStartDate(), request.getEndDate(), request.getStatus());

        // Lấy manager từ request hoặc current user
        User manager;
        if (request.getManagerId() != null) {
            manager = userRepository.findById(request.getManagerId())
                    .orElseThrow(() -> new RuntimeException("Manager not found with id: " + request.getManagerId()));
        } else {
            manager = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        }

        // Tạo project
        Project project = new Project();
        project.setManager(manager);
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setStatus(determineInitialStatus(request.getStartDate(), request.getStatus()));
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());

        Project savedProject = projectRepository.save(project);

        // Thêm thành viên vào project
        if (request.getMembers() != null && !request.getMembers().isEmpty()) {
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                User user = userRepository.findById(memberRequest.getUserId())
                        .orElseThrow(
                                () -> new RuntimeException("User not found with id: " + memberRequest.getUserId()));

                ProjectMember projectMember = new ProjectMember();
                projectMember.setProject(savedProject);
                projectMember.setUser(user);
                projectMember.setProjectRole(memberRequest.getRole().toProjectRole());

                projectMemberRepository.save(projectMember);
            }

            // Auto-create tasks if project has datasets and is ACTIVE
            if (savedProject.getStatus() == ProjectStatus.ACTIVE &&
                    savedProject.getDatasets() != null && !savedProject.getDatasets().isEmpty()) {
                log.info("Auto-creating tasks for new ACTIVE project: {}", savedProject.getName());
                autoCreateTasksForProject(savedProject.getId());
            }
        }

        return mapToResponse(savedProject);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getAllProjects() {
        return projectRepository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProjectById(Long id) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        return mapToResponse(project);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByManager(Long managerId) {
        return projectRepository.findByManagerIdAndIsDeletedFalse(managerId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByAnnotator(Long annotatorId) {
        List<ProjectMember> projectMembers = projectMemberRepository.findByUserIdAndIsActiveTrue(annotatorId);

        return projectMembers.stream()
                .filter(member -> member
                        .getProjectRole() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.ANNOTATOR)
                .map(ProjectMember::getProject)
                .filter(project -> !project.getIsDeleted())
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByReviewer(Long reviewerId) {
        List<ProjectMember> projectMembers = projectMemberRepository.findByUserIdAndIsActiveTrue(reviewerId);

        return projectMembers.stream()
                .filter(member -> member
                        .getProjectRole() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.REVIEWER)
                .map(ProjectMember::getProject)
                .filter(project -> !project.getIsDeleted())
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteProject(Long id) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        handleProjectStatusChange(id, project.getStatus(), ProjectStatus.DELETED);
        project.setStatus(ProjectStatus.DELETED);
        project.setIsDeleted(true);
        projectRepository.save(project);

        log.info("Project {} marked as DELETED and soft-deleted", id);
    }

    @Transactional
    public ProjectResponse updateProject(Long id, UpdateProjectRequest request) {
        // Tìm project
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));

        // Validate dates if changed
        if (request.getStartDate() != null || request.getEndDate() != null) {
            LocalDateTime newStartDate = request.getStartDate() != null ? request.getStartDate()
                    : project.getStartDate();
            LocalDateTime newEndDate = request.getEndDate() != null ? request.getEndDate() : project.getEndDate();
            ProjectStatus newStatus = request.getStatus() != null ? request.getStatus() : project.getStatus();
            validateProjectDates(newStartDate, newEndDate, newStatus);
        }

        // Track old status to handle status changes
        ProjectStatus oldStatus = project.getStatus();
        ProjectStatus newStatus = request.getStatus();

        // Cập nhật thông tin project
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setStatus(request.getStatus());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());

        // Handle project status changes
        if (oldStatus != newStatus) {
            handleProjectStatusChange(project.getId(), oldStatus, newStatus);
            if (newStatus == ProjectStatus.DELETED) {
                project.setIsDeleted(true);
            }
        }

        // Cập nhật manager nếu có
        if (request.getManagerId() != null) {
            User newManager = userRepository.findById(request.getManagerId())
                    .orElseThrow(() -> new RuntimeException("Manager not found with id: " + request.getManagerId()));
            project.setManager(newManager);
        }

        Project updatedProject = projectRepository.save(project);

        // Cập nhật datasets nếu có
        if (request.getDatasetIds() != null) {
            // Get existing dataset IDs before update
            List<Long> existingDatasetIds = project.getDatasets().stream()
                    .map(Dataset::getId)
                    .collect(Collectors.toList());

            // Clear existing datasets
            project.getDatasets().clear();

            // Add new datasets and identify newly added ones
            List<Long> newlyAddedDatasetIds = new ArrayList<>();
            for (Long datasetId : request.getDatasetIds()) {
                Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                        .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
                project.getDatasets().add(dataset);

                if (!existingDatasetIds.contains(datasetId)) {
                    newlyAddedDatasetIds.add(datasetId);
                }
            }

            updatedProject = projectRepository.save(project);

            // Handle removed datasets - archive their tasks
            List<Long> removedDatasetIds = new ArrayList<>();
            for (Long existingId : existingDatasetIds) {
                if (!request.getDatasetIds().contains(existingId)) {
                    removedDatasetIds.add(existingId);
                }
            }

            for (Long removedDatasetId : removedDatasetIds) {
                handleDatasetRemovalFromProject(project.getId(), removedDatasetId);
            }

            // Auto-create AnnotatorTask and ReviewTask for newly added datasets (only if
            // ACTIVE)
            if (project.getStatus() == ProjectStatus.ACTIVE) {
                for (Long newDatasetId : newlyAddedDatasetIds) {
                    autoCreateTasksForNewDataset(project.getId(), newDatasetId);
                }
            }

            log.info("Updated project with {} datasets: added {} new, removed {} datasets",
                    project.getDatasets().size(), newlyAddedDatasetIds.size(), removedDatasetIds.size());
        }

        // Cập nhật label schemas nếu có
        if (request.getLabelSchemaIds() != null) {
            // Get existing label schema IDs before update
            List<Long> existingLabelSchemaIds = labelSchemaRepository.findByProjectId(project.getId())
                    .stream()
                    .map(LabelSchema::getId)
                    .collect(Collectors.toList());

            // Deactivate label schemas not in the new list
            for (Long existingSchemaId : existingLabelSchemaIds) {
                if (!request.getLabelSchemaIds().contains(existingSchemaId)) {
                    LabelSchema schema = labelSchemaRepository.findById(existingSchemaId).orElse(null);
                    if (schema != null) {
                        schema.setIsActive(false);
                        labelSchemaRepository.save(schema);
                    }
                }
            }

            // Identify newly added label schemas
            List<Long> newlyAddedLabelSchemaIds = new ArrayList<>();
            for (Long schemaId : request.getLabelSchemaIds()) {
                if (!existingLabelSchemaIds.contains(schemaId)) {
                    newlyAddedLabelSchemaIds.add(schemaId);

                    // Activate the schema if it was previously deactivated
                    LabelSchema schema = labelSchemaRepository.findById(schemaId).orElse(null);
                    if (schema != null) {
                        schema.setIsActive(true);
                        labelSchemaRepository.save(schema);
                    }
                }
            }

            // Auto-create annotation tasks for newly added label schemas
            if (!newlyAddedLabelSchemaIds.isEmpty()) {
                // TODO: Create AnnotatorTask for newly added label schemas if needed
                log.info("Added {} new label schema(s) to project {}",
                        newlyAddedLabelSchemaIds.size(), project.getId());
            }
        }

        // Cập nhật thành viên nếu có
        if (request.getMembers() != null) {
            List<ProjectMember> currentMembers = projectMemberRepository
                    .findByProjectIdAndIsActiveTrue(project.getId());

            Map<Long, ProjectRole> requestedRolesByUserId = new HashMap<>();
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                requestedRolesByUserId.put(memberRequest.getUserId(), memberRequest.getRole().toProjectRole());
            }

            // Handle removed members or role changes before applying the new member list
            for (ProjectMember member : currentMembers) {
                Long userId = member.getUser().getId();
                ProjectRole oldRole = member.getProjectRole();
                ProjectRole requestedRole = requestedRolesByUserId.get(userId);

                if (requestedRole == null || requestedRole != oldRole) {
                    handleMemberRoleRemoval(project.getId(), userId, oldRole);
                }
            }

            // Deactivate các thành viên hiện tại
            for (ProjectMember member : currentMembers) {
                member.setIsActive(false);
                projectMemberRepository.save(member);
            }

            // Track newly added members to create tasks
            List<Long> newAnnotatorIds = new ArrayList<>();
            List<Long> newReviewerIds = new ArrayList<>();

            // Thêm thành viên mới
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                User user = userRepository.findById(memberRequest.getUserId())
                        .orElseThrow(
                                () -> new RuntimeException("User not found with id: " + memberRequest.getUserId()));

                // Kiểm tra xem user đã có trong project chưa
                ProjectMember existingMember = projectMemberRepository
                        .findByProjectIdAndUserId(project.getId(), user.getId())
                        .orElse(null);

                boolean isNewMember = (existingMember == null);
                ProjectRole newRole = memberRequest.getRole().toProjectRole();
                ProjectRole oldRole = existingMember != null ? existingMember.getProjectRole() : null;
                boolean isRoleChanged = existingMember != null && oldRole != newRole;

                if (existingMember != null) {
                    // Kích hoạt lại và cập nhật role
                    existingMember.setIsActive(true);
                    existingMember.setProjectRole(newRole);
                    projectMemberRepository.save(existingMember);
                } else {
                    // Tạo mới
                    ProjectMember projectMember = new ProjectMember();
                    projectMember.setProject(updatedProject);
                    projectMember.setUser(user);
                    projectMember.setProjectRole(newRole);
                    projectMemberRepository.save(projectMember);
                }

                // Track new/role-changed members for task creation
                if (isNewMember || isRoleChanged) {
                    if (newRole == ProjectRole.ANNOTATOR) {
                        newAnnotatorIds.add(user.getId());
                    } else if (newRole == ProjectRole.REVIEWER) {
                        newReviewerIds.add(user.getId());
                    }
                }
            }

            // Auto-create tasks for new members (only if project is ACTIVE)
            if (project.getStatus() == ProjectStatus.ACTIVE) {
                for (Long annotatorId : newAnnotatorIds) {
                    autoCreateTasksForNewAnnotator(project.getId(), annotatorId);
                }

                for (Long reviewerId : newReviewerIds) {
                    autoCreateTasksForNewReviewer(project.getId(), reviewerId);
                }

                if (!newAnnotatorIds.isEmpty() || !newReviewerIds.isEmpty()) {
                    log.info("Auto-created tasks for {} new annotators and {} new reviewers",
                            newAnnotatorIds.size(), newReviewerIds.size());
                }
            } else {
                log.info("Project is not ACTIVE (status: {}), skipping task creation for new members",
                        project.getStatus());
            }
        }

        // Cập nhật labels nếu có
        if (request.getLabels() != null) {
            // Sync mode: payload labels là danh sách cuối cùng cho các schema được gửi lên
            // (upsert + remove labels cũ không còn trong payload)
            Set<Long> touchedSchemaIds = new HashSet<>();
            Map<Long, Set<Long>> keptLabelIdsBySchema = new HashMap<>();

            if (request.getLabels().isEmpty()) {
                // Empty list => clear all labels in all schemas of this project
                List<LabelSchema> projectSchemas = labelSchemaRepository.findByProjectId(project.getId());
                for (LabelSchema schema : projectSchemas) {
                    List<Label> existingLabels = labelRepository.findByLabelSchemaId(schema.getId());
                    if (!existingLabels.isEmpty()) {
                        labelRepository.deleteAll(existingLabels);
                    }
                }
            }

            for (UpdateLabelRequest labelRequest : request.getLabels()) {
                if (labelRequest.getId() != null) {
                    // Update existing label
                    Label existingLabel = labelRepository.findById(labelRequest.getId())
                            .orElseThrow(
                                    () -> new RuntimeException("Label not found with id: " + labelRequest.getId()));

                    // Verify label belongs to this project
                    if (!existingLabel.getLabelSchema().getProject().getId().equals(project.getId())) {
                        throw new RuntimeException("Label does not belong to this project");
                    }

                    Long oldSchemaId = existingLabel.getLabelSchema().getId();
                    touchedSchemaIds.add(oldSchemaId);

                    // Optional: move label to another schema in the same project
                    if (labelRequest.getSchemaId() != null
                            && !labelRequest.getSchemaId().equals(existingLabel.getLabelSchema().getId())) {
                        LabelSchema targetSchema = labelSchemaRepository.findById(labelRequest.getSchemaId())
                                .orElseThrow(() -> new RuntimeException(
                                        "Label schema not found with id: " + labelRequest.getSchemaId()));

                        if (!targetSchema.getProject().getId().equals(project.getId())) {
                            throw new RuntimeException("Target label schema does not belong to this project");
                        }

                        existingLabel.setLabelSchema(targetSchema);
                        touchedSchemaIds.add(targetSchema.getId());
                    }

                    existingLabel.setLabelName(labelRequest.getLabelName());
                    Label savedLabel = labelRepository.save(existingLabel);

                    Long finalSchemaId = savedLabel.getLabelSchema().getId();
                    keptLabelIdsBySchema.computeIfAbsent(finalSchemaId, key -> new HashSet<>())
                            .add(savedLabel.getId());
                } else if (labelRequest.getSchemaId() != null) {
                    // Create new label
                    LabelSchema schema = labelSchemaRepository.findById(labelRequest.getSchemaId())
                            .orElseThrow(() -> new RuntimeException(
                                    "Label schema not found with id: " + labelRequest.getSchemaId()));

                    // Verify schema belongs to this project
                    if (!schema.getProject().getId().equals(project.getId())) {
                        throw new RuntimeException("Label schema does not belong to this project");
                    }

                    touchedSchemaIds.add(schema.getId());

                    Label newLabel = new Label();
                    newLabel.setLabelSchema(schema);
                    newLabel.setLabelName(labelRequest.getLabelName());
                    newLabel.setCreatedBy(resolveCurrentUser().orElse(project.getManager()));
                    Label savedLabel = labelRepository.save(newLabel);

                    keptLabelIdsBySchema.computeIfAbsent(schema.getId(), key -> new HashSet<>())
                            .add(savedLabel.getId());
                }
            }

            // Remove stale labels in touched schemas
            for (Long schemaId : touchedSchemaIds) {
                Set<Long> keptIds = keptLabelIdsBySchema.getOrDefault(schemaId, Collections.emptySet());
                List<Label> existingLabels = labelRepository.findByLabelSchemaId(schemaId);
                List<Label> toDelete = existingLabels.stream()
                        .filter(label -> !keptIds.contains(label.getId()))
                        .collect(Collectors.toList());
                if (!toDelete.isEmpty()) {
                    labelRepository.deleteAll(toDelete);
                }
            }
        }

        // Cập nhật guidelines nếu có
        if (request.getGuidelines() != null) {
            for (UpdateGuidelineRequest guidelineRequest : request.getGuidelines()) {
                if (guidelineRequest.getId() != null) {
                    // Update existing guideline
                    LabelingGuideline existingGuideline = guidelineRepository.findById(guidelineRequest.getId())
                            .orElseThrow(() -> new RuntimeException(
                                    "Guideline not found with id: " + guidelineRequest.getId()));

                    // Verify guideline belongs to this project
                    if (!existingGuideline.getProject().getId().equals(project.getId())) {
                        throw new RuntimeException("Guideline does not belong to this project");
                    }

                    existingGuideline.setTitle(guidelineRequest.getTitle());
                    existingGuideline.setContentMarkdown(guidelineRequest.getContentMarkdown());
                    existingGuideline.setAttachmentUrl(guidelineRequest.getAttachmentUrl());
                    guidelineRepository.save(existingGuideline);
                } else {
                    // Create new guideline
                    LabelingGuideline newGuideline = new LabelingGuideline();
                    newGuideline.setProject(updatedProject);
                    newGuideline.setTitle(guidelineRequest.getTitle());
                    newGuideline.setContentMarkdown(guidelineRequest.getContentMarkdown());
                    newGuideline.setAttachmentUrl(guidelineRequest.getAttachmentUrl());
                    guidelineRepository.save(newGuideline);
                }
            }
        }

        return mapToResponse(updatedProject);
    }

    private ProjectStatus determineInitialStatus(LocalDateTime startDate, ProjectStatus requestedStatus) {
        if (startDate == null) {
            return requestedStatus;
        }

        LocalDateTime now = LocalDateTime.now(resolveZoneId());
        if (startDate.isAfter(now)) {
            return ProjectStatus.DRAFT;
        }

        return requestedStatus;
    }

    private ZoneId resolveZoneId() {
        try {
            return ZoneId.of(appTimeZone);
        } catch (Exception ex) {
            log.warn("Invalid app.timezone '{}', fallback to system default", appTimeZone);
            return ZoneId.systemDefault();
        }
    }

    private ProjectResponse mapToResponse(Project project) {
        // Lấy danh sách thành viên
        List<ProjectMemberResponse> members = projectMemberRepository
                .findByProjectIdAndIsActiveTrue(project.getId())
                .stream()
                .map(this::mapToMemberResponse)
                .collect(Collectors.toList());

        // Lấy danh sách dataset IDs
        List<Long> datasetIds = project.getDatasets().stream()
                .filter(dataset -> !dataset.getIsDeleted())
                .map(dataset -> dataset.getId())
                .collect(Collectors.toList());

        // Lấy danh sách label schemas với labels
        List<LabelSchemaWithLabelsResponse> labelSchemas = labelSchemaRepository
                .findByProjectIdAndIsActiveTrue(project.getId())
                .stream()
                .map(this::mapToLabelSchemaWithLabelsResponse)
                .collect(Collectors.toList());

        // Lấy danh sách guidelines
        List<GuidelineResponse> guidelines = guidelineRepository
                .findByProjectId(project.getId())
                .stream()
                .map(this::mapToGuidelineResponse)
                .collect(Collectors.toList());

        ProjectResponse response = new ProjectResponse();
        response.setId(project.getId());
        response.setManagerId(project.getManager().getId());
        response.setManagerName(project.getManager().getFullName());
        response.setName(project.getName());
        response.setDescription(project.getDescription());
        response.setStatus(project.getStatus());
        response.setCreatedAt(project.getCreatedAt());
        response.setStartDate(project.getStartDate());
        response.setEndDate(project.getEndDate());
        response.setMembers(members);
        response.setDatasetIds(datasetIds);
        response.setLabelSchemas(labelSchemas);
        response.setGuidelines(guidelines);

        return response;
    }

    private ProjectMemberResponse mapToMemberResponse(ProjectMember member) {
        return new ProjectMemberResponse(
                member.getUser().getId(),
                member.getUser().getFullName(),
                member.getUser().getEmail(),
                MemberRole.fromProjectRole(member.getProjectRole()));
    }

    private LabelSchemaWithLabelsResponse mapToLabelSchemaWithLabelsResponse(LabelSchema schema) {
        // Lấy danh sách labels của schema
        List<LabelResponse> labels = labelRepository.findByLabelSchemaId(schema.getId())
                .stream()
                .map(this::mapToLabelResponse)
                .collect(Collectors.toList());

        LabelSchemaWithLabelsResponse response = new LabelSchemaWithLabelsResponse();
        response.setId(schema.getId());
        response.setProjectId(schema.getProject().getId());
        response.setSchemaName(schema.getSchemaName());
        response.setAnnotationType(schema.getAnnotationType());
        response.setDescription(schema.getDescription());
        response.setIsActive(schema.getIsActive());
        response.setLabels(labels);

        return response;
    }

    private LabelResponse mapToLabelResponse(Label label) {
        return new LabelResponse(
                label.getId(),
                label.getLabelSchema().getId(),
                label.getLabelName(),
                label.getCreatedBy() != null ? label.getCreatedBy().getId() : null);
    }

    private Optional<User> resolveCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getPrincipal()
                : null;
        if (principal instanceof User user) {
            return Optional.of(user);
        }
        return Optional.empty();
    }

    private GuidelineResponse mapToGuidelineResponse(LabelingGuideline guideline) {
        return new GuidelineResponse(
                guideline.getId(),
                guideline.getProject().getId(),
                guideline.getTitle(),
                guideline.getContentMarkdown(),
                guideline.getAttachmentUrl());
    }

    /**
     * Auto-create tasks for all project members and datasets
     * Creates AnnotatorTask for each (annotator × dataset)
     * Creates ReviewTask for each (reviewer × annotatorTask)
     */
    @Transactional
    public void autoCreateTasksForProject(Long projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

        // Get all active annotators in project
        List<ProjectMember> annotators = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.ANNOTATOR);

        // Get all datasets in project
        List<Dataset> datasets = new ArrayList<>(project.getDatasets());

        if (datasets.isEmpty()) {
            log.info("No datasets found in project {}. Skipping task creation.", projectId);
            return;
        }

        // Get first active label schema as default (or you can modify logic as needed)
        List<LabelSchema> labelSchemas = labelSchemaRepository.findByProjectId(projectId)
                .stream()
                .filter(schema -> schema.getIsActive() != null && schema.getIsActive())
                .collect(Collectors.toList());

        if (labelSchemas.isEmpty()) {
            log.warn("No active label schema found for project {}. Tasks may need schema assignment.", projectId);
        }

        LabelSchema defaultSchema = labelSchemas.isEmpty() ? null : labelSchemas.get(0);

        // Calculate proper task dates with time allocation
        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        // Create AnnotatorTask for each annotator × dataset
        List<AnnotatorTask> createdAnnotatorTasks = new ArrayList<>();
        for (ProjectMember annotatorMember : annotators) {
            for (Dataset dataset : datasets) {
                // Check if task already exists
                boolean exists = annotatorTaskRepository.findByAnnotatorId(annotatorMember.getUser().getId())
                        .stream()
                        .anyMatch(task -> task.getDataset().getId().equals(dataset.getId())
                                && task.getProject().getId().equals(projectId));

                if (!exists) {
                    AnnotatorTask task = new AnnotatorTask();
                    task.setAnnotator(annotatorMember.getUser());
                    task.setProject(project);
                    task.setDataset(dataset);
                    task.setLabelSchema(defaultSchema);
                    task.setTaskName("Label dataset: " + dataset.getName());
                    task.setDescription("Annotate all items in dataset " + dataset.getName());
                    task.setStatus(AnnotatorTaskStatus.ASSIGNED);
                    task.setStartDate(dates.annotationStart);
                    task.setDueDate(dates.annotationDue);

                    AnnotatorTask savedTask = annotatorTaskRepository.save(task);
                    createdAnnotatorTasks.add(savedTask);
                    log.info("Created AnnotatorTask for annotator {} on dataset {} (due: {})",
                            annotatorMember.getUser().getUsername(), dataset.getName(),
                            dates.annotationDue.toLocalDate());
                }
            }
        }

        // Get all active reviewers in project
        List<ProjectMember> reviewers = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.REVIEWER);

        // Get all AnnotatorTasks in project (including newly created)
        List<AnnotatorTask> allAnnotatorTasks = annotatorTaskRepository.findByProjectId(projectId);

        // Create ReviewTask for each reviewer × annotatorTask
        for (ProjectMember reviewerMember : reviewers) {
            for (AnnotatorTask annotatorTask : allAnnotatorTasks) {
                // Check if review task already exists
                boolean exists = reviewTaskRepository.findByReviewerId(reviewerMember.getUser().getId())
                        .stream()
                        .anyMatch(rt -> rt.getAnnotatorTask().getId().equals(annotatorTask.getId()));

                if (!exists) {
                    ReviewTask reviewTask = new ReviewTask();
                    reviewTask.setReviewer(reviewerMember.getUser());
                    reviewTask.setAnnotatorTask(annotatorTask);
                    reviewTask.setTaskName("Review: " + annotatorTask.getTaskName());
                    reviewTask.setDescription("Review annotations by " + annotatorTask.getAnnotator().getUsername()
                            + " on dataset " + annotatorTask.getDataset().getName());
                    reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
                    reviewTask.setStartDate(dates.reviewStart);
                    reviewTask.setDueDate(dates.reviewDue);

                    reviewTaskRepository.save(reviewTask);
                    log.info("Created ReviewTask for reviewer {} on annotator task {} (due: {})",
                            reviewerMember.getUser().getUsername(), annotatorTask.getId(),
                            dates.reviewDue.toLocalDate());
                }
            }
        }

        log.info("Auto-created {} AnnotatorTasks and ReviewTasks for project {}",
                createdAnnotatorTasks.size(), projectId);

        if (!createdAnnotatorTasks.isEmpty()) {
            notificationService.notifyTasksAutoCreated(projectId, createdAnnotatorTasks.size());
        }
    }

    /**
     * Auto-create tasks when a new annotator is added to project
     */
    @Transactional
    public void autoCreateTasksForNewAnnotator(Long projectId, Long annotatorUserId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));
        User annotator = userRepository.findById(annotatorUserId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + annotatorUserId));

        List<Dataset> datasets = new ArrayList<>(project.getDatasets());
        if (datasets.isEmpty()) {
            log.info("No datasets in project {}. No tasks created for annotator.", projectId);
            return;
        }

        // Get first active label schema
        LabelSchema defaultSchema = labelSchemaRepository.findByProjectId(projectId)
                .stream()
                .filter(schema -> schema.getIsActive() != null && schema.getIsActive())
                .findFirst()
                .orElse(null);

        // Calculate proper task dates
        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        // Create AnnotatorTask for each dataset
        List<AnnotatorTask> createdTasks = new ArrayList<>();
        for (Dataset dataset : datasets) {
            AnnotatorTask task = new AnnotatorTask();
            task.setAnnotator(annotator);
            task.setProject(project);
            task.setDataset(dataset);
            task.setLabelSchema(defaultSchema);
            task.setTaskName("Label dataset: " + dataset.getName());
            task.setDescription("Annotate all items in dataset " + dataset.getName());
            task.setStatus(AnnotatorTaskStatus.ASSIGNED);
            task.setStartDate(dates.annotationStart);
            task.setDueDate(dates.annotationDue);

            createdTasks.add(annotatorTaskRepository.save(task));
        }

        log.info("Created {} AnnotatorTasks for new annotator {} in project {} (annotation phase: {} to {})",
                createdTasks.size(), annotator.getUsername(), projectId,
                dates.annotationStart.toLocalDate(), dates.annotationDue.toLocalDate());

        // Create ReviewTasks for all reviewers to review these new annotator tasks
        List<ProjectMember> reviewers = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.REVIEWER);

        for (AnnotatorTask annotatorTask : createdTasks) {
            for (ProjectMember reviewerMember : reviewers) {
                ReviewTask reviewTask = new ReviewTask();
                reviewTask.setReviewer(reviewerMember.getUser());
                reviewTask.setAnnotatorTask(annotatorTask);
                reviewTask.setTaskName("Review: " + annotatorTask.getTaskName());
                reviewTask.setDescription("Review annotations by " + annotator.getUsername()
                        + " on dataset " + annotatorTask.getDataset().getName());
                reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
                reviewTask.setStartDate(dates.reviewStart);
                reviewTask.setDueDate(dates.reviewDue);

                reviewTaskRepository.save(reviewTask);
            }
        }

        log.info("Created ReviewTasks for {} reviewers (review phase: {} to {})",
                reviewers.size(), dates.reviewStart.toLocalDate(), dates.reviewDue.toLocalDate());

        if (!createdTasks.isEmpty()) {
            notificationService.notifyTasksAutoCreated(projectId, createdTasks.size());
        }
    }

    /**
     * Auto-create review tasks when a new reviewer is added to project
     */
    @Transactional
    public void autoCreateTasksForNewReviewer(Long projectId, Long reviewerUserId) {
        User reviewer = userRepository.findById(reviewerUserId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + reviewerUserId));
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

        // Get all AnnotatorTasks in project
        List<AnnotatorTask> annotatorTasks = annotatorTaskRepository.findByProjectId(projectId);

        if (annotatorTasks.isEmpty()) {
            log.info("No annotator tasks in project {}. No review tasks created.", projectId);
            return;
        }

        // Calculate review dates based on project timeline
        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        // Create ReviewTask for each AnnotatorTask
        int createdCount = 0;
        for (AnnotatorTask annotatorTask : annotatorTasks) {
            ReviewTask reviewTask = new ReviewTask();
            reviewTask.setReviewer(reviewer);
            reviewTask.setAnnotatorTask(annotatorTask);
            reviewTask.setTaskName("Review: " + annotatorTask.getTaskName());
            reviewTask.setDescription("Review annotations by " + annotatorTask.getAnnotator().getUsername()
                    + " on dataset " + annotatorTask.getDataset().getName());
            reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
            reviewTask.setStartDate(dates.reviewStart);
            reviewTask.setDueDate(dates.reviewDue);

            reviewTaskRepository.save(reviewTask);
            createdCount++;
        }

        log.info("Created {} ReviewTasks for new reviewer {} in project {} (review phase: {} to {})",
                createdCount, reviewer.getUsername(), projectId,
                dates.reviewStart.toLocalDate(), dates.reviewDue.toLocalDate());
    }

    /**
     * Auto-create annotator tasks when a new dataset is added to project
     * Also creates review tasks for all reviewers
     */
    @Transactional
    public void autoCreateTasksForNewDataset(Long projectId, Long datasetId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));
        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));

        // Get all active annotators
        List<ProjectMember> annotators = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.ANNOTATOR);

        if (annotators.isEmpty()) {
            log.info("No annotators in project {}. No tasks created for dataset {}.", projectId, datasetId);
            return;
        }

        // Get first active label schema
        LabelSchema defaultSchema = labelSchemaRepository.findByProjectId(projectId)
                .stream()
                .filter(schema -> schema.getIsActive() != null && schema.getIsActive())
                .findFirst()
                .orElse(null);

        // Calculate proper task dates
        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        // Create AnnotatorTask for each annotator
        List<AnnotatorTask> createdTasks = new ArrayList<>();
        for (ProjectMember annotatorMember : annotators) {
            AnnotatorTask task = new AnnotatorTask();
            task.setAnnotator(annotatorMember.getUser());
            task.setProject(project);
            task.setDataset(dataset);
            task.setLabelSchema(defaultSchema);
            task.setTaskName("Label dataset: " + dataset.getName());
            task.setDescription("Annotate all items in dataset " + dataset.getName());
            task.setStatus(AnnotatorTaskStatus.ASSIGNED);
            task.setStartDate(dates.annotationStart);
            task.setDueDate(dates.annotationDue);

            createdTasks.add(annotatorTaskRepository.save(task));
        }

        log.info("Created {} AnnotatorTasks for new dataset {} in project {} (annotation: {} to {})",
                createdTasks.size(), dataset.getName(), projectId,
                dates.annotationStart.toLocalDate(), dates.annotationDue.toLocalDate());

        // Create ReviewTasks for all reviewers
        List<ProjectMember> reviewers = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.REVIEWER);

        int reviewTaskCount = 0;
        for (AnnotatorTask annotatorTask : createdTasks) {
            for (ProjectMember reviewerMember : reviewers) {
                ReviewTask reviewTask = new ReviewTask();
                reviewTask.setReviewer(reviewerMember.getUser());
                reviewTask.setAnnotatorTask(annotatorTask);
                reviewTask.setTaskName("Review: " + annotatorTask.getTaskName());
                reviewTask.setDescription("Review annotations by " + annotatorTask.getAnnotator().getUsername()
                        + " on dataset " + dataset.getName());
                reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
                reviewTask.setStartDate(dates.reviewStart);
                reviewTask.setDueDate(dates.reviewDue);

                reviewTaskRepository.save(reviewTask);
                reviewTaskCount++;
            }
        }

        log.info("Created {} ReviewTasks for new dataset (review: {} to {})",
                reviewTaskCount, dates.reviewStart.toLocalDate(), dates.reviewDue.toLocalDate());

        if (!createdTasks.isEmpty()) {
            notificationService.notifyTasksAutoCreated(projectId, createdTasks.size());
        }
    }

    /**
     * Calculate task dates based on project timeline with proper time allocation:
     * - Annotation in normal flow: first 60% of project duration
     * - Rework window for rejected annotations: next 30% of project duration
     * - Final 10% is protected (no new reject expected)
     *
     * Reviewer tasks stay open for the full project timeline so reviewers can review
     * initial annotations and rework submissions.
     */
    private TaskDateAllocation calculateTaskDates(LocalDateTime projectStart, LocalDateTime projectEnd) {
        if (projectStart == null || projectEnd == null) {
            // Fallback to default durations
            LocalDateTime now = LocalDateTime.now();
            return new TaskDateAllocation(
                    now,
                    now.plusDays(18), // 60% of 30 days for normal annotation flow
                    now,
                    now.plusDays(30) // reviewer has the full project window
            );
        }

        long totalDays = java.time.Duration.between(projectStart, projectEnd).toDays();

        // Time allocation percentages
        double ANNOTATION_PERCENTAGE = 0.60; // 60% for normal in-progress annotation

        long annotationDays = (long) (totalDays * ANNOTATION_PERCENTAGE);

        // Ensure minimum durations
        if (annotationDays < 1)
            annotationDays = 1;

        LocalDateTime annotationStart = projectStart;
        LocalDateTime annotationDue = projectStart.plusDays(annotationDays);
        LocalDateTime reviewStart = projectStart;
        LocalDateTime reviewDue = projectEnd;

        // Ensure annotation due does not exceed project end.
        if (annotationDue.isAfter(projectEnd)) {
            annotationDue = projectEnd;
        }

        return new TaskDateAllocation(annotationStart, annotationDue, reviewStart, reviewDue);
    }

    /**
     * Inner class to hold calculated task dates
     */
    private static class TaskDateAllocation {
        final LocalDateTime annotationStart;
        final LocalDateTime annotationDue;
        final LocalDateTime reviewStart;
        final LocalDateTime reviewDue;

        TaskDateAllocation(LocalDateTime annotationStart, LocalDateTime annotationDue,
                LocalDateTime reviewStart, LocalDateTime reviewDue) {
            this.annotationStart = annotationStart;
            this.annotationDue = annotationDue;
            this.reviewStart = reviewStart;
            this.reviewDue = reviewDue;
        }
    }

    /**
     * Validate project dates for business logic
     */
    private void validateProjectDates(LocalDateTime startDate, LocalDateTime endDate, ProjectStatus status) {
        if (startDate != null && endDate != null) {
            if (endDate.isBefore(startDate) || endDate.isEqual(startDate)) {
                throw new IllegalArgumentException("Project end date must be after start date");
            }

            // For ACTIVE projects, end date should be in the future
            if (status == ProjectStatus.ACTIVE && endDate.isBefore(LocalDateTime.now())) {
                throw new IllegalArgumentException("Active project end date must be in the future");
            }

            // Validate minimum project duration (at least 1 day)
            if (java.time.Duration.between(startDate, endDate).toDays() < 1) {
                throw new IllegalArgumentException("Project duration must be at least 1 day");
            }
        }
    }

    /**
     * Validate task dates against project timeline
     */
    private void validateTaskDates(LocalDateTime taskStart, LocalDateTime taskDue,
            LocalDateTime projectStart, LocalDateTime projectEnd) {
        if (taskStart != null && taskDue != null) {
            if (taskDue.isBefore(taskStart) || taskDue.isEqual(taskStart)) {
                throw new IllegalArgumentException("Task due date must be after start date");
            }
        }

        // Task should be within project timeline
        if (projectStart != null && taskStart != null && taskStart.isBefore(projectStart)) {
            log.warn("Task start date is before project start date. Adjusting to project start.");
        }

        if (projectEnd != null && taskDue != null && taskDue.isAfter(projectEnd)) {
            log.warn("Task due date is after project end date. This may cause timeline issues.");
        }
    }

    /**
     * Handle project status changes and update related tasks
     */
    @Transactional
    public void handleProjectStatusChange(Long projectId, ProjectStatus oldStatus, ProjectStatus newStatus) {
        if (oldStatus == newStatus) {
            return;
        }

        log.info("Project {} status changing from {} to {}", projectId, oldStatus, newStatus);

        List<AnnotatorTask> annotatorTasks = annotatorTaskRepository.findByProjectId(projectId);

        if (newStatus == ProjectStatus.DELETED) {
            int deletedAnnotatorTasks = 0;
            int deletedReviewTasks = 0;

            for (AnnotatorTask task : annotatorTasks) {
                if (task.getStatus() != AnnotatorTaskStatus.DELETED) {
                    task.setStatus(AnnotatorTaskStatus.DELETED);
                    annotatorTaskRepository.save(task);
                    deletedAnnotatorTasks++;
                }

                List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
                for (ReviewTask reviewTask : reviewTasks) {
                    if (reviewTask.getStatus() != ReviewTaskStatus.DELETED) {
                        reviewTask.setStatus(ReviewTaskStatus.DELETED);
                        reviewTaskRepository.save(reviewTask);
                        deletedReviewTasks++;
                    }
                }
            }

            log.info("Marked {} annotator tasks and {} review tasks as DELETED for project {}",
                    deletedAnnotatorTasks, deletedReviewTasks, projectId);

            notificationService.notifyProjectStatusChanged(projectId, oldStatus.name(), newStatus.name());
            notificationService.notifyProjectTaskRefresh(projectId, "PROJECT_DELETED");
        } else if (newStatus == ProjectStatus.ARCHIVED) {
            validateConsensusCoverageBeforeArchive(projectId);

            // Archive all non-completed tasks
            for (AnnotatorTask task : annotatorTasks) {
                if (task.getStatus() == AnnotatorTaskStatus.ASSIGNED ||
                        task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS ||
                        task.getStatus() == AnnotatorTaskStatus.SUBMITTED ||
                        task.getStatus() == AnnotatorTaskStatus.REWORK_REQUIRED ||
                        task.getStatus() == AnnotatorTaskStatus.RELABEL_SUBMITTED) {
                    task.setStatus(AnnotatorTaskStatus.ARCHIVED);
                    annotatorTaskRepository.save(task);
                }

                // Archive related review tasks
                List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
                for (ReviewTask reviewTask : reviewTasks) {
                    if (reviewTask.getStatus() != ReviewTaskStatus.ARCHIVED &&
                            reviewTask.getStatus() != ReviewTaskStatus.DELETED) {
                        reviewTask.setStatus(ReviewTaskStatus.ARCHIVED);
                        reviewTaskRepository.save(reviewTask);
                    }
                }
            }
            log.info("Archived all active tasks for project {}", projectId);
            notificationService.notifyProjectStatusChanged(projectId, oldStatus.name(), newStatus.name());
            notificationService.notifyProjectTaskRefresh(projectId, "PROJECT_ARCHIVED");
        } else if (newStatus == ProjectStatus.DRAFT && oldStatus == ProjectStatus.ACTIVE) {
            // When reverting to DRAFT, mark tasks as ASSIGNED (reset to initial state)
            for (AnnotatorTask task : annotatorTasks) {
                if (task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS) {
                    task.setStatus(AnnotatorTaskStatus.ASSIGNED);
                    annotatorTaskRepository.save(task);
                    log.info("Reset task {} to ASSIGNED status", task.getId());
                }
            }
        } else if (newStatus == ProjectStatus.ACTIVE && oldStatus == ProjectStatus.DRAFT) {
            // When activating from DRAFT, tasks remain ASSIGNED and ready to start
            log.info("Project activated. {} tasks are ready to start", annotatorTasks.size());
        }
    }

    private void validateConsensusCoverageBeforeArchive(Long projectId) {
        List<Long> dataItemIds = projectRepository.findById(projectId)
                .map(Project::getDatasets)
                .orElse(Collections.emptySet())
                .stream()
                .flatMap(dataset -> dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).stream())
                .map(DataItem::getId)
                .distinct()
                .collect(Collectors.toList());

        if (dataItemIds.isEmpty()) {
            return;
        }

        List<AnnotatorTask> projectTasks = annotatorTaskRepository.findByProjectId(projectId);
        Set<Long> coveredDataItemIds = projectTasks.stream()
                .flatMap(task -> consensusRepository.findByAnnotatorTaskId(task.getId()).stream())
                .map(AnnotationConsensus::getDataItem)
                .filter(Objects::nonNull)
                .map(DataItem::getId)
                .collect(Collectors.toSet());

        long missingCount = dataItemIds.stream()
                .filter(id -> !coveredDataItemIds.contains(id))
                .count();

        if (missingCount == 0) {
            return;
        }

        boolean strictMode = "strict".equalsIgnoreCase(consensusArchiveValidationMode);
        String message = String.format(
                "Cannot archive project %d: missing consensus/finalResult for %d/%d data item(s)",
                projectId, missingCount, dataItemIds.size());

        if (strictMode) {
            throw new IllegalStateException(message);
        }

        log.warn("{} (archive-validation-mode={})", message, consensusArchiveValidationMode);
    }

    /**
     * Handle dataset removal from project - archive related tasks
     */
    @Transactional
    public void handleDatasetRemovalFromProject(Long projectId, Long datasetId) {
        log.info("Removing dataset {} from project {}, archiving related tasks", datasetId, projectId);

        // Find all annotator tasks for this dataset in this project
        List<AnnotatorTask> tasksToArchive = annotatorTaskRepository.findByDatasetId(datasetId)
                .stream()
                .filter(task -> task.getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        for (AnnotatorTask task : tasksToArchive) {
            // Only archive if not already archived or deleted
            if (task.getStatus() != AnnotatorTaskStatus.ARCHIVED &&
                    task.getStatus() != AnnotatorTaskStatus.DELETED) {

                task.setStatus(AnnotatorTaskStatus.ARCHIVED);
                annotatorTaskRepository.save(task);
                log.info("Archived annotator task {} for removed dataset", task.getId());

                // Archive related review tasks
                List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
                for (ReviewTask reviewTask : reviewTasks) {
                    if (reviewTask.getStatus() != ReviewTaskStatus.ARCHIVED &&
                            reviewTask.getStatus() != ReviewTaskStatus.DELETED) {
                        reviewTask.setStatus(ReviewTaskStatus.ARCHIVED);
                        reviewTaskRepository.save(reviewTask);
                    }
                }
            }
        }

        log.info("Archived {} tasks for removed dataset {}", tasksToArchive.size(), datasetId);
    }

    /**
     * Update tasks when project dates change
     */
    @Transactional
    public void updateTaskDatesForProject(Long projectId, LocalDateTime newProjectEnd) {
        if (newProjectEnd == null) {
            return;
        }

        List<AnnotatorTask> tasks = annotatorTaskRepository.findByProjectId(projectId);
        int updatedCount = 0;

        for (AnnotatorTask task : tasks) {
            // Only update tasks that are not completed
            if (task.getStatus() == AnnotatorTaskStatus.ASSIGNED
                    || task.getStatus() == AnnotatorTaskStatus.IN_PROGRESS) {
                // If task due date is after new project end, adjust it
                if (task.getDueDate().isAfter(newProjectEnd)) {
                    task.setDueDate(newProjectEnd.minusDays(1)); // Set to 1 day before project end
                    annotatorTaskRepository.save(task);
                    updatedCount++;

                    // Update related review tasks
                    List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
                    for (ReviewTask reviewTask : reviewTasks) {
                        if (reviewTask.getDueDate().isAfter(newProjectEnd)) {
                            reviewTask.setDueDate(newProjectEnd);
                            reviewTaskRepository.save(reviewTask);
                        }
                    }
                }
            }
        }

        if (updatedCount > 0) {
            log.info("Updated due dates for {} tasks to align with new project end date", updatedCount);
        }
    }

    /**
     * Handle tasks when a member is removed from project or switched role.
     * - Not started tasks (ASSIGNED): mark DELETED
     * - Started/finished tasks: mark ARCHIVED to preserve history
     */
    @Transactional
    public void handleMemberRoleRemoval(Long projectId, Long userId, ProjectRole oldRole) {
        if (oldRole == ProjectRole.ANNOTATOR) {
            List<AnnotatorTask> annotatorTasks = annotatorTaskRepository
                    .findByAnnotatorIdAndProjectId(userId, projectId);

            for (AnnotatorTask task : annotatorTasks) {
                if (task.getStatus() == AnnotatorTaskStatus.ARCHIVED || task.getStatus() == AnnotatorTaskStatus.DELETED) {
                    continue;
                }

                boolean isStarted = task.getStatus() != AnnotatorTaskStatus.ASSIGNED;
                task.setStatus(isStarted ? AnnotatorTaskStatus.ARCHIVED : AnnotatorTaskStatus.DELETED);
                annotatorTaskRepository.save(task);

                List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
                for (ReviewTask reviewTask : reviewTasks) {
                    if (reviewTask.getStatus() == ReviewTaskStatus.ARCHIVED || reviewTask.getStatus() == ReviewTaskStatus.DELETED) {
                        continue;
                    }

                        boolean reviewStarted = reviewTask.getStatus() == ReviewTaskStatus.IN_PROGRESS
                            || reviewTask.getStatus() == ReviewTaskStatus.COMPLETED
                            || reviewTask.getStatus() == ReviewTaskStatus.WAITING_RELABEL_RESULT;
                    reviewTask.setStatus(reviewStarted ? ReviewTaskStatus.ARCHIVED : ReviewTaskStatus.DELETED);
                    reviewTaskRepository.save(reviewTask);
                }
            }
        } else if (oldRole == ProjectRole.REVIEWER) {
            List<ReviewTask> reviewTasks = reviewTaskRepository.findByReviewerId(userId)
                    .stream()
                    .filter(task -> task.getAnnotatorTask().getProject().getId().equals(projectId))
                    .collect(Collectors.toList());

            for (ReviewTask reviewTask : reviewTasks) {
                if (reviewTask.getStatus() == ReviewTaskStatus.ARCHIVED || reviewTask.getStatus() == ReviewTaskStatus.DELETED) {
                    continue;
                }

                boolean isStarted = reviewTask.getStatus() == ReviewTaskStatus.IN_PROGRESS
                    || reviewTask.getStatus() == ReviewTaskStatus.COMPLETED
                    || reviewTask.getStatus() == ReviewTaskStatus.WAITING_RELABEL_RESULT;
                reviewTask.setStatus(isStarted ? ReviewTaskStatus.ARCHIVED : ReviewTaskStatus.DELETED);
                reviewTaskRepository.save(reviewTask);
            }
        }
    }
}
