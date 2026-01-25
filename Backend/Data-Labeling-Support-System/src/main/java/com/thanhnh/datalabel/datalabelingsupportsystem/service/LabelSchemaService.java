package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.CreateLabelSchemaRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabelSchemaService {
    private final LabelSchemaRepository labelSchemaRepository;
    private final ProjectRepository projectRepository;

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
}
