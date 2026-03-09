package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.CreateLabelSchemaRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LabelSchemaService {
    private final LabelSchemaRepository labelSchemaRepository;
    private final ProjectRepository projectRepository;
    private final AnnotationTaskRepository annotationTaskRepository;
    private final DatasetService datasetService;

    @Transactional
    public LabelSchemaResponse createLabelSchema(Long projectId, CreateLabelSchemaRequest request) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

        LabelSchema labelSchema = new LabelSchema();
        labelSchema.setProject(project);
        labelSchema.setSchemaName(request.getSchemaName());
        labelSchema.setAnnotationType(request.getAnnotationType());
        labelSchema.setDescription(request.getDescription());
        labelSchema.setIsActive(true);
        
        LabelSchema savedSchema = labelSchemaRepository.save(labelSchema);
        
        // Auto-create annotation tasks for all existing datasets in the project
        autoCreateTasksForNewLabelSchema(project, savedSchema);
        
        return mapToResponse(savedSchema);
    }

    @Transactional(readOnly = true)
    public List<LabelSchemaResponse> getLabelSchemasByProject(Long projectId) {
        return labelSchemaRepository.findByProjectId(projectId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public LabelSchemaResponse getLabelSchemaById(Long id) {
        LabelSchema schema = labelSchemaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Label schema not found with id: " + id));
        return mapToResponse(schema);
    }

    private LabelSchemaResponse mapToResponse(LabelSchema schema) {
        return new LabelSchemaResponse(
                schema.getId(),
                schema.getProject().getId(),
                schema.getSchemaName(),
                schema.getAnnotationType(),
                schema.getDescription(),
                schema.getIsActive()
        );
    }
    
    /**
     * Auto-create annotation tasks for new label schema with all existing datasets
     */
    private void autoCreateTasksForNewLabelSchema(Project project, LabelSchema labelSchema) {
        // Get all datasets in the project
        List<Dataset> datasets = project.getDatasets().stream().toList();
        
        if (datasets.isEmpty()) {
            log.debug("No datasets found in project {}, skipping auto-create tasks", project.getId());
            return;
        }
        
        int createdCount = 0;
        for (Dataset dataset : datasets) {
            // Check if task already exists for this dataset and label schema combination
            Optional<AnnotationTask> existingTask = annotationTaskRepository
                    .findByProjectIdAndDatasetIdAndLabelSchemaId(
                            project.getId(), dataset.getId(), labelSchema.getId());
            
            if (existingTask.isEmpty()) {
                try {
                    // Initialize DataItems from files if not already created
                    datasetService.initializeDataItemsFromFiles(dataset.getId());
                    
                    // Create new task
                    AnnotationTask task = new AnnotationTask();
                    task.setProject(project);
                    task.setDataset(dataset);
                    task.setLabelSchema(labelSchema);
                    task.setStatus(TaskStatus.ASSIGNED);
                    task.setDueDate(null); // Can be set later via update
                    
                    annotationTaskRepository.save(task);
                    createdCount++;
                    log.debug("Auto-created annotation task for dataset {} with label schema {}",
                            dataset.getId(), labelSchema.getId());
                } catch (Exception e) {
                    log.error("Failed to create annotation task for dataset {} with label schema {}: {}",
                            dataset.getId(), labelSchema.getId(), e.getMessage());
                }
            } else {
                log.debug("Task already exists for dataset {} and label schema {}",
                        dataset.getId(), labelSchema.getId());
            }
        }
        
        if (createdCount > 0) {
            log.info("Auto-created {} annotation task(s) for label schema {} with {} existing dataset(s)",
                    createdCount, labelSchema.getId(), datasets.size());
        }
    }
}
