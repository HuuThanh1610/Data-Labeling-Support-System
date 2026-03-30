package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.CreateGuidelineRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline.GuidelineResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.LabelingGuidelineService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/projects/{projectId}/guidelines")
@RequiredArgsConstructor
@Tag(name = "Guidelines", description = "Labeling guideline management endpoints")
public class LabelingGuidelineController {
    private final LabelingGuidelineService guidelineService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create guideline", description = "Create a new labeling guideline for a project")
    public ResponseEntity<GuidelineResponse> createGuideline(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateGuidelineRequest request) {
        GuidelineResponse response = guidelineService.createGuideline(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get guidelines by project", description = "Retrieve all guidelines for a project")
    public ResponseEntity<List<GuidelineResponse>> getGuidelinesByProject(@PathVariable Long projectId) {
        List<GuidelineResponse> guidelines = guidelineService.getGuidelinesByProject(projectId);
        return ResponseEntity.ok(guidelines);
    }

    @GetMapping("/{guidelineId}")
    @Operation(summary = "Get guideline by ID", description = "Retrieve a specific guideline")
    public ResponseEntity<GuidelineResponse> getGuidelineById(
            @PathVariable Long projectId,
            @PathVariable Long guidelineId) {
        GuidelineResponse guideline = guidelineService.getGuidelineById(guidelineId);
        return ResponseEntity.ok(guideline);
    }
}
