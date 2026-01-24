package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.CreateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelingGuideline;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelingGuidelineRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabelingGuidelineService {
    private final LabelingGuidelineRepository guidelineRepository;
    private final ProjectRepository projectRepository;

    @Transactional
    public GuidelineResponse createGuideline(Long projectId, CreateGuidelineRequest request) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

        LabelingGuideline guideline = new LabelingGuideline();
        guideline.setProject(project);
        guideline.setTitle(request.getTitle());
        guideline.setContentMarkdown(request.getContentMarkdown());
        guideline.setAttachmentUrl(request.getAttachmentUrl());
        
        LabelingGuideline savedGuideline = guidelineRepository.save(guideline);
        return mapToResponse(savedGuideline);
    }

    @Transactional(readOnly = true)
    public List<GuidelineResponse> getGuidelinesByProject(Long projectId) {
        return guidelineRepository.findByProjectId(projectId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public GuidelineResponse getGuidelineById(Long id) {
        LabelingGuideline guideline = guidelineRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Guideline not found with id: " + id));
        return mapToResponse(guideline);
    }

    private GuidelineResponse mapToResponse(LabelingGuideline guideline) {
        return new GuidelineResponse(
                guideline.getId(),
                guideline.getProject().getId(),
                guideline.getTitle(),
                guideline.getContentMarkdown(),
                guideline.getAttachmentUrl()
        );
    }
}
