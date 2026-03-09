package com.thanhnh.datalabel.datalabelingsupportsystem.service;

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
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelingGuideline;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelingGuidelineRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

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
    private final AnnotationTaskRepository annotationTaskRepository;
    private final DatasetService datasetService;

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest request) {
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
        project.setStatus(request.getStatus());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());
        
        Project savedProject = projectRepository.save(project);
        
        // Thêm thành viên vào project
        if (request.getMembers() != null && !request.getMembers().isEmpty()) {
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                User user = userRepository.findById(memberRequest.getUserId())
                        .orElseThrow(() -> new RuntimeException("User not found with id: " + memberRequest.getUserId()));
                
                ProjectMember projectMember = new ProjectMember();
                projectMember.setProject(savedProject);
                projectMember.setUser(user);
                projectMember.setProjectRole(memberRequest.getRole().toProjectRole());
                
                projectMemberRepository.save(projectMember);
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
                .filter(member -> member.getProjectRole() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.ANNOTATOR)
                .map(ProjectMember::getProject)
                .filter(project -> !project.getIsDeleted())
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByReviewer(Long reviewerId) {
        List<ProjectMember> projectMembers = projectMemberRepository.findByUserIdAndIsActiveTrue(reviewerId);
        
        return projectMembers.stream()
                .filter(member -> member.getProjectRole() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.REVIEWER)
                .map(ProjectMember::getProject)
                .filter(project -> !project.getIsDeleted())
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteProject(Long id) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        
        // Mark all tasks as DELETED when project is deleted
        List<AnnotationTask> tasks = annotationTaskRepository.findByProjectId(id);
        LocalDateTime now = LocalDateTime.now();
        for (AnnotationTask task : tasks) {
            if (task.getArchivedAt() == null) {
                task.setStatus(TaskStatus.DELETED);
                task.setArchivedAt(now);
                task.setArchiveReason("Project deleted");
                annotationTaskRepository.save(task);
            }
        }
        
        project.setIsDeleted(true);
        projectRepository.save(project);
    }

    @Transactional
    public ProjectResponse updateProject(Long id, UpdateProjectRequest request) {
        // Tìm project
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        
        // Cập nhật thông tin project
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setStatus(request.getStatus());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());
        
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
            
            // Auto-create annotation tasks for newly added datasets
            if (!newlyAddedDatasetIds.isEmpty()) {
                // Get active label schemas for this project
                List<LabelSchema> labelSchemas = labelSchemaRepository.findByProjectIdAndIsActiveTrue(project.getId());
                
                if (!labelSchemas.isEmpty()) {
                    // Create tasks for ALL active label schemas (not just the first one)
                    for (LabelSchema labelSchema : labelSchemas) {
                        for (Long datasetId : newlyAddedDatasetIds) {
                            // Check if task already exists
                            Optional<AnnotationTask> existingTask = annotationTaskRepository
                                    .findByProjectIdAndDatasetIdAndLabelSchemaId(
                                            project.getId(), datasetId, labelSchema.getId());
                            
                            if (existingTask.isEmpty()) {
                                createAnnotationTaskForUpdate(project.getId(), datasetId, labelSchema.getId(), request.getEndDate());
                            }
                        }
                    }
                    log.info("Auto-created tasks for {} newly added dataset(s) with {} label schema(s) in project {}",
                            newlyAddedDatasetIds.size(), labelSchemas.size(), project.getId());
                } else {
                    log.warn("Cannot auto-create tasks for newly added datasets in project {}: No active label schema found. " +
                            "Please create a label schema first.", project.getId());
                }
            }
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
                // Get all datasets in the project
                List<Dataset> datasets = project.getDatasets().stream().toList();
                
                if (!datasets.isEmpty()) {
                    // Create tasks for ALL datasets with newly added label schemas
                    for (Long labelSchemaId : newlyAddedLabelSchemaIds) {
                        for (Dataset dataset : datasets) {
                            // Check if task already exists
                            Optional<AnnotationTask> existingTask = annotationTaskRepository
                                    .findByProjectIdAndDatasetIdAndLabelSchemaId(
                                            project.getId(), dataset.getId(), labelSchemaId);
                            
                            if (existingTask.isEmpty()) {
                                createAnnotationTaskForUpdate(project.getId(), dataset.getId(), labelSchemaId, request.getEndDate());
                            }
                        }
                    }
                    log.info("Auto-created tasks for {} newly added label schema(s) with {} dataset(s) in project {}",
                            newlyAddedLabelSchemaIds.size(), datasets.size(), project.getId());
                } else {
                    log.warn("Cannot auto-create tasks for newly added label schemas in project {}: No dataset found. " +
                            "Please add datasets first.", project.getId());
                }
            }
        }
        
        // Cập nhật thành viên nếu có
        if (request.getMembers() != null) {
            // Deactivate các thành viên hiện tại
            List<ProjectMember> currentMembers = projectMemberRepository.findByProjectIdAndIsActiveTrue(project.getId());
            for (ProjectMember member : currentMembers) {
                member.setIsActive(false);
                projectMemberRepository.save(member);
            }
            
            // Thêm thành viên mới
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                User user = userRepository.findById(memberRequest.getUserId())
                        .orElseThrow(() -> new RuntimeException("User not found with id: " + memberRequest.getUserId()));
                
                // Kiểm tra xem user đã có trong project chưa
                ProjectMember existingMember = projectMemberRepository
                        .findByProjectIdAndUserId(project.getId(), user.getId())
                        .orElse(null);
                
                if (existingMember != null) {
                    // Kích hoạt lại và cập nhật role
                    existingMember.setIsActive(true);
                    existingMember.setProjectRole(memberRequest.getRole().toProjectRole());
                    projectMemberRepository.save(existingMember);
                } else {
                    // Tạo mới
                    ProjectMember projectMember = new ProjectMember();
                    projectMember.setProject(updatedProject);
                    projectMember.setUser(user);
                    projectMember.setProjectRole(memberRequest.getRole().toProjectRole());
                    projectMemberRepository.save(projectMember);
                }
            }
        }
        
        // Cập nhật labels nếu có
        if (request.getLabels() != null) {
            for (UpdateLabelRequest labelRequest : request.getLabels()) {
                if (labelRequest.getId() != null) {
                    // Update existing label
                    Label existingLabel = labelRepository.findById(labelRequest.getId())
                            .orElseThrow(() -> new RuntimeException("Label not found with id: " + labelRequest.getId()));
                    existingLabel.setLabelName(labelRequest.getLabelName());
                    existingLabel.setColorCode(labelRequest.getColorCode());
                    existingLabel.setShortcutKey(labelRequest.getShortcutKey());
                    labelRepository.save(existingLabel);
                } else if (labelRequest.getSchemaId() != null) {
                    // Create new label
                    LabelSchema schema = labelSchemaRepository.findById(labelRequest.getSchemaId())
                            .orElseThrow(() -> new RuntimeException("Label schema not found with id: " + labelRequest.getSchemaId()));
                    
                    // Verify schema belongs to this project
                    if (!schema.getProject().getId().equals(project.getId())) {
                        throw new RuntimeException("Label schema does not belong to this project");
                    }
                    
                    Label newLabel = new Label();
                    newLabel.setLabelSchema(schema);
                    newLabel.setLabelName(labelRequest.getLabelName());
                    newLabel.setColorCode(labelRequest.getColorCode());
                    newLabel.setShortcutKey(labelRequest.getShortcutKey());
                    labelRepository.save(newLabel);
                }
            }
        }
        
        // Cập nhật guidelines nếu có
        if (request.getGuidelines() != null) {
            for (UpdateGuidelineRequest guidelineRequest : request.getGuidelines()) {
                if (guidelineRequest.getId() != null) {
                    // Update existing guideline
                    LabelingGuideline existingGuideline = guidelineRepository.findById(guidelineRequest.getId())
                            .orElseThrow(() -> new RuntimeException("Guideline not found with id: " + guidelineRequest.getId()));
                    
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
                MemberRole.fromProjectRole(member.getProjectRole())
        );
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
                label.getColorCode(),
                label.getShortcutKey()
        );
    }
    
    private GuidelineResponse mapToGuidelineResponse(LabelingGuideline guideline) {
        return new GuidelineResponse(
                guideline.getId(),
                guideline.getProject().getId(),
                guideline.getTitle(),
                guideline.getContentMarkdown(),
                guideline.getAttachmentUrl()
        );
    }
    
    /**
     * Auto-create annotation task when updating project with new datasets
     */
    private void createAnnotationTaskForUpdate(Long projectId, Long datasetId, Long labelSchemaId, LocalDateTime endDate) {
        try {
            Project project = projectRepository.findById(projectId)
                    .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

            Dataset dataset = datasetRepository.findById(datasetId)
                    .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + datasetId));

            LabelSchema labelSchema = labelSchemaRepository.findById(labelSchemaId)
                    .orElseThrow(() -> new IllegalArgumentException("Label schema not found: " + labelSchemaId));

            // Initialize DataItems from files if not already created
            datasetService.initializeDataItemsFromFiles(datasetId);

            // Create task
            AnnotationTask task = new AnnotationTask();
            task.setProject(project);
            task.setDataset(dataset);
            task.setLabelSchema(labelSchema);
            task.setStatus(TaskStatus.ASSIGNED);
            task.setDueDate(endDate);

            annotationTaskRepository.save(task);
            log.info("Auto-created annotation task for updated project {}, dataset {}, label schema {}",
                    projectId, datasetId, labelSchemaId);
        } catch (Exception e) {
            log.error("Failed to create annotation task for project {}, dataset {}: {}", 
                    projectId, datasetId, e.getMessage());
        }
    }
}
