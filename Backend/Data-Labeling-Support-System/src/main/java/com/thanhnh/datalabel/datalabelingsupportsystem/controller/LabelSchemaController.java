package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.CreateLabelSchemaRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.labelschema.LabelSchemaResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.LabelSchemaService;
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
@RequestMapping("/projects/{projectId}/label-schemas")
@RequiredArgsConstructor
@Tag(name = "Label Schemas", description = "Label schema management endpoints")
public class LabelSchemaController {
    private final LabelSchemaService labelSchemaService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create label schema", description = "Create a new label schema for annotation type")
    public ResponseEntity<LabelSchemaResponse> createLabelSchema(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateLabelSchemaRequest request) {
        LabelSchemaResponse response = labelSchemaService.createLabelSchema(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get label schemas by project", description = "Retrieve all label schemas for a project")
    public ResponseEntity<List<LabelSchemaResponse>> getLabelSchemasByProject(@PathVariable Long projectId) {
        List<LabelSchemaResponse> schemas = labelSchemaService.getLabelSchemasByProject(projectId);
        return ResponseEntity.ok(schemas);
    }

    @GetMapping("/{schemaId}")
    @Operation(summary = "Get label schema by ID", description = "Retrieve a specific label schema")
    public ResponseEntity<LabelSchemaResponse> getLabelSchemaById(
            @PathVariable Long projectId,
            @PathVariable Long schemaId) {
        LabelSchemaResponse schema = labelSchemaService.getLabelSchemaById(schemaId);
        return ResponseEntity.ok(schema);
    }
}
