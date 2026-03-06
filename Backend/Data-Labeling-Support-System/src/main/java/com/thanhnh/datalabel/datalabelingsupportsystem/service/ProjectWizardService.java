package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CreateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProjectWizardService {

    private final ProjectService projectService;
    private final DatasetService datasetService;
    private final LabelSchemaService labelSchemaService;
    private final LabelService labelService;
    private final LabelingGuidelineService guidelineService;
    private final AnnotationTaskRepository annotationTaskRepository;
    private final ProjectRepository projectRepository;
    private final DatasetRepository datasetRepository;
    private final LabelSchemaRepository labelSchemaRepository;

    @Transactional
    public CompleteProjectSetupResponse setupCompleteProject(CompleteProjectSetupRequest request) {
        log.info("Starting complete project setup: {}", request.getName());

        // Step 1: Create Project
        CreateProjectRequest projectRequest = new CreateProjectRequest();
        projectRequest.setName(request.getName());
        projectRequest.setDescription(request.getDescription());
        projectRequest.setStatus(request.getStatus());

        ProjectResponse project = projectService.createProject(projectRequest);
        log.info("Created project with id: {}", project.getId());

        // Step 2: Create Dataset (if provided)
        DatasetResponse dataset = null;
        if (request.getDatasetName() != null && !request.getDatasetName().isEmpty()) {
            CreateDatasetRequest datasetRequest = new CreateDatasetRequest();
            datasetRequest.setName(request.getDatasetName());
            datasetRequest.setFiles(null); // Files uploaded separately

            dataset = datasetService.createDataset(project.getId(), datasetRequest);
            log.info("Created dataset with id: {}", dataset.getId());
        }

        // Step 3: Create Label Schema (if provided)
        LabelSchemaResponse labelSchema = null;
        if (request.getLabelSchema() != null) {
            labelSchema = labelSchemaService.createLabelSchema(project.getId(), request.getLabelSchema());
            log.info("Created label schema with id: {}", labelSchema.getId());
        }

        // Step 4: Create Labels (if provided)
        List<LabelResponse> labels = new ArrayList<>();
        if (request.getLabels() != null && labelSchema != null) {
            for (var labelRequest : request.getLabels()) {
                LabelResponse label = labelService.createLabel(labelSchema.getId(), labelRequest);
                labels.add(label);
            }
            log.info("Created {} labels", labels.size());
        }

        // Step 5: Create Guidelines (if provided)
        List<GuidelineResponse> guidelines = new ArrayList<>();
        if (request.getGuidelines() != null) {
            for (var guidelineRequest : request.getGuidelines()) {
                GuidelineResponse guideline = guidelineService.createGuideline(project.getId(), guidelineRequest);
                guidelines.add(guideline);
            }
            log.info("Created {} guidelines", guidelines.size());
        }

        // Step 6: Auto-create annotation task (if both dataset and label schema exist)
        if (dataset != null && labelSchema != null) {
            createAnnotationTask(project.getId(), dataset.getId(), labelSchema.getId());
            log.info("Auto-created annotation task for dataset {} with label schema {}",
                    dataset.getId(), labelSchema.getId());
        }

        CompleteProjectSetupResponse response = new CompleteProjectSetupResponse();
        response.setProject(project);
        response.setDataset(dataset);
        response.setLabelSchema(labelSchema);
        response.setLabels(labels);
        response.setGuidelines(guidelines);
        response.setMessage("Project setup completed successfully");

        log.info("Complete project setup finished for project: {}", project.getId());
        return response;
    }

    /**
     * Auto-create annotation task for a dataset with label schema
     */
    private void createAnnotationTask(Long projectId, Long datasetId, Long labelSchemaId) {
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
        task.setDueDate(null); // Can be set later via update

        annotationTaskRepository.save(task);
        log.info("Created annotation task for project {}, dataset {}, label schema {}",
                projectId, datasetId, labelSchemaId);
    }
}
