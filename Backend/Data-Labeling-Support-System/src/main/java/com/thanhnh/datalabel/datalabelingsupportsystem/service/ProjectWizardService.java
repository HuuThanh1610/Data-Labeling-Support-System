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
            datasetRequest.setStorageUrl(request.getDatasetStorageUrl());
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
}
