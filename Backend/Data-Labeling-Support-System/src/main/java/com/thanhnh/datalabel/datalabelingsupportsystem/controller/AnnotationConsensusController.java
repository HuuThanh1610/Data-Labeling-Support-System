package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.ConsensusResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.CreateConsensusRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.UpdateConsensusRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AnnotationConsensusService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/consensus")
@RequiredArgsConstructor
@Tag(name = "Annotation Consensus", description = "Annotation consensus management endpoints")
public class AnnotationConsensusController {

    private final AnnotationConsensusService consensusService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'REVIEWER')")
    @Operation(summary = "Create consensus", description = "Create a new annotation consensus for a data item in a task")
    public ResponseEntity<ConsensusResponse> createConsensus(
            @Valid @RequestBody CreateConsensusRequest request) {
        ConsensusResponse response = consensusService.createConsensus(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get consensus by ID", description = "Retrieve a specific consensus by its ID")
    public ResponseEntity<ConsensusResponse> getConsensusById(@PathVariable Long id) {
        ConsensusResponse response = consensusService.getConsensusById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @Operation(summary = "Get all consensus (paginated)", description = "Retrieve all consensus with pagination")
    public ResponseEntity<PageResponse<ConsensusResponse>> getAllConsensus(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "decidedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {

        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        Page<ConsensusResponse> consensusPage = consensusService.getAllConsensus(pageable);
        PageResponse<ConsensusResponse> response = PageResponse.of(consensusPage);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/task/{taskId}")
    @Operation(summary = "Get consensus by task", description = "Retrieve all consensus for a specific task with pagination")
    public ResponseEntity<PageResponse<ConsensusResponse>> getConsensusByTask(
            @PathVariable Long taskId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "decidedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {

        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        Page<ConsensusResponse> consensusPage = consensusService.getConsensusByTask(taskId, pageable);
        PageResponse<ConsensusResponse> response = PageResponse.of(consensusPage);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/data-item/{dataItemId}")
    @Operation(summary = "Get consensus by data item", description = "Retrieve all consensus for a specific data item with pagination")
    public ResponseEntity<PageResponse<ConsensusResponse>> getConsensusByDataItem(
            @PathVariable Long dataItemId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "decidedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {

        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        Page<ConsensusResponse> consensusPage = consensusService.getConsensusByDataItem(dataItemId, pageable);
        PageResponse<ConsensusResponse> response = PageResponse.of(consensusPage);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/acceptance/{isAccepted}")
    @Operation(summary = "Get consensus by acceptance", description = "Retrieve all consensus filtered by acceptance status with pagination")
    public ResponseEntity<PageResponse<ConsensusResponse>> getConsensusByAcceptance(
            @PathVariable Boolean isAccepted,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "decidedAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {

        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        Page<ConsensusResponse> consensusPage = consensusService.getConsensusByAcceptance(isAccepted, pageable);
        PageResponse<ConsensusResponse> response = PageResponse.of(consensusPage);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'REVIEWER')")
    @Operation(summary = "Update consensus", description = "Update an existing consensus")
    public ResponseEntity<ConsensusResponse> updateConsensus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateConsensusRequest request) {
        ConsensusResponse response = consensusService.updateConsensus(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Delete consensus", description = "Delete a consensus by ID")
    public ResponseEntity<Void> deleteConsensus(@PathVariable Long id) {
        consensusService.deleteConsensus(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/task/{taskId}/stats")
    @Operation(summary = "Get consensus statistics by task", description = "Get count statistics for consensus in a task")
    public ResponseEntity<Map<String, Object>> getConsensusStatsByTask(@PathVariable Long taskId) {
        long totalCount = consensusService.countByTask(taskId);
        long acceptedCount = consensusService.countByTaskAndAcceptance(taskId, true);
        long rejectedCount = consensusService.countByTaskAndAcceptance(taskId, false);

        Map<String, Object> stats = new HashMap<>();
        stats.put("taskId", taskId);
        stats.put("totalConsensus", totalCount);
        stats.put("acceptedConsensus", acceptedCount);
        stats.put("rejectedConsensus", rejectedCount);
        stats.put("acceptanceRate", totalCount > 0 ? (double) acceptedCount / totalCount * 100 : 0.0);

        return ResponseEntity.ok(stats);
    }
}
