package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.LabelService;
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
@RequestMapping("/label-schemas/{schemaId}/labels")
@RequiredArgsConstructor
@Tag(name = "Labels", description = "Label management endpoints")
public class LabelController {
    private final LabelService labelService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create label", description = "Create a new label within a label schema")
    public ResponseEntity<LabelResponse> createLabel(
            @PathVariable Long schemaId,
            @Valid @RequestBody CreateLabelRequest request) {
        LabelResponse response = labelService.createLabel(schemaId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get labels by schema", description = "Retrieve all labels for a label schema")
    public ResponseEntity<List<LabelResponse>> getLabelsBySchema(@PathVariable Long schemaId) {
        List<LabelResponse> labels = labelService.getLabelsBySchema(schemaId);
        return ResponseEntity.ok(labels);
    }

    @GetMapping("/{labelId}")
    @Operation(summary = "Get label by ID", description = "Retrieve a specific label")
    public ResponseEntity<LabelResponse> getLabelById(
            @PathVariable Long schemaId,
            @PathVariable Long labelId) {
        LabelResponse label = labelService.getLabelById(labelId);
        return ResponseEntity.ok(label);
    }
}
