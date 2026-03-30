package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.UpdateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotationService;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.LabelService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping
@RequiredArgsConstructor
@Tag(name = "Labels", description = "Label management endpoints")
public class LabelController {
    private final LabelService labelService;
    private final AnnotationService annotationService;

    @PostMapping("/label-schemas/{schemaId}/labels")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create label", description = "Create a new label within a label schema")
    public ResponseEntity<LabelResponse> createLabel(
            @PathVariable Long schemaId,
            @Valid @RequestBody CreateLabelRequest request) {
        LabelResponse response = labelService.createLabel(schemaId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/label-schemas/{schemaId}/labels")
    @Operation(summary = "Get labels by schema", description = "Retrieve all labels for a label schema")
    public ResponseEntity<List<LabelResponse>> getLabelsBySchema(@PathVariable Long schemaId) {
        List<LabelResponse> labels = labelService.getLabelsBySchema(schemaId);
        return ResponseEntity.ok(labels);
    }

    @GetMapping("/label-schemas/{schemaId}/labels/{labelId}")
    @Operation(summary = "Get label by ID", description = "Retrieve a specific label")
    public ResponseEntity<LabelResponse> getLabelById(
            @PathVariable Long schemaId,
            @PathVariable Long labelId) {
        LabelResponse label = labelService.getLabelById(labelId);
        return ResponseEntity.ok(label);
    }

    @PostMapping("/labels/projects/{projectId}/tasks/{taskId}")
    @Operation(summary = "Create label while annotating", description = "Allow annotator to create a new label in the task label schema if it does not exist")
    public ResponseEntity<ApiResponse<LabelResponse>> createLabelWhileAnnotating(
            @PathVariable Long projectId,
            @PathVariable Long taskId,
            @Valid @RequestBody CreateLabelRequest request,
            @AuthenticationPrincipal User currentUser) {

        LabelResponse response = annotationService.createLabelWhileAnnotating(
                projectId, taskId, request, currentUser.getId());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Label created successfully", response));
    }

    @PutMapping("/labels/projects/{projectId}/tasks/{taskId}/{labelId}")
    @Operation(summary = "Update label while annotating", description = "Allow annotator to update only labels created by themselves in the task label schema")
    public ResponseEntity<ApiResponse<LabelResponse>> updateLabelWhileAnnotating(
            @PathVariable Long projectId,
            @PathVariable Long taskId,
            @PathVariable Long labelId,
            @Valid @RequestBody UpdateLabelRequest request,
            @AuthenticationPrincipal User currentUser) {

        LabelResponse response = annotationService.updateLabelWhileAnnotating(
                projectId, taskId, labelId, request, currentUser.getId());

        return ResponseEntity.ok(ApiResponse.success("Label updated successfully", response));
    }

    @DeleteMapping("/labels/projects/{projectId}/tasks/{taskId}/{labelId}")
    @Operation(summary = "Delete label while annotating", description = "Allow annotator to delete only labels created by themselves in the task label schema")
    public ResponseEntity<ApiResponse<Void>> deleteLabelWhileAnnotating(
            @PathVariable Long projectId,
            @PathVariable Long taskId,
            @PathVariable Long labelId,
            @AuthenticationPrincipal User currentUser) {

        annotationService.deleteLabelWhileAnnotating(projectId, taskId, labelId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Label deleted successfully", null));
    }
}
