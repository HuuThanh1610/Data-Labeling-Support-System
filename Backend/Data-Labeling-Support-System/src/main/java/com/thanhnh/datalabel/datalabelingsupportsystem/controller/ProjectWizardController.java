package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CompleteProjectSetupResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.ProjectWizardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/project-wizard")
@RequiredArgsConstructor
@Tag(name = "Project Wizard", description = "Multi-step project setup workflow")
public class ProjectWizardController {
    
    private final ProjectWizardService projectWizardService;

    @PostMapping("/complete-setup")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(
        summary = "Complete project setup in one request",
        description = "Create project with all configurations (dataset info, label schema, labels, guidelines) in a single transaction. Files should be uploaded separately after getting the dataset ID."
    )
    public ResponseEntity<CompleteProjectSetupResponse> setupCompleteProject(
            @Valid @RequestBody CompleteProjectSetupRequest request) {
        CompleteProjectSetupResponse response = projectWizardService.setupCompleteProject(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
