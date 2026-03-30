package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.ConsensusResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.CreateConsensusRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.consensus.UpdateConsensusRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.BadRequestException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationConsensus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationConsensusRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnnotationConsensusService {

    private final AnnotationConsensusRepository consensusRepository;
    private final AnnotatorTaskRepository taskRepository;
    private final DataItemRepository dataItemRepository;
    private final ReviewTaskRepository reviewTaskRepository;

    @Transactional
    public ConsensusResponse createConsensus(CreateConsensusRequest request) {
        // Validate task exists
        AnnotatorTask task = taskRepository.findById(request.getTaskId())
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + request.getTaskId()));

        validateConsensusWriteGate(task.getProject());

        // Validate data item exists
        DataItem dataItem = dataItemRepository.findById(request.getDataItemId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Data item not found with id: " + request.getDataItemId()));

        // Check if consensus already exists for this task and data item
        consensusRepository.findByAnnotatorTaskIdAndDataItemId(request.getTaskId(), request.getDataItemId())
                .ifPresent(existing -> {
                    throw new BadRequestException("Consensus already exists for task " + request.getTaskId()
                            + " and data item " + request.getDataItemId());
                });

        AnnotationConsensus consensus = new AnnotationConsensus();
        consensus.setAnnotatorTask(task);
        consensus.setDataItem(dataItem);
        consensus.setFinalResult(request.getFinalResult());
        consensus.setApproveRate(request.getApproveRate());
        consensus.setIsAccepted(request.getIsAccepted());
        consensus.setDecidedAt(LocalDateTime.now());

        AnnotationConsensus saved = consensusRepository.save(consensus);
        log.info("Created consensus {} for task {} and data item {}", saved.getId(), request.getTaskId(),
                request.getDataItemId());

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public ConsensusResponse getConsensusById(Long id) {
        AnnotationConsensus consensus = consensusRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Consensus not found with id: " + id));
        return mapToResponse(consensus);
    }

    @Transactional(readOnly = true)
    public List<ConsensusResponse> getAllConsensus() {
        return consensusRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<ConsensusResponse> getAllConsensus(Pageable pageable) {
        return consensusRepository.findAll(pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<ConsensusResponse> getConsensusByTask(Long taskId) {
        return consensusRepository.findByAnnotatorTaskId(taskId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<ConsensusResponse> getConsensusByTask(Long taskId, Pageable pageable) {
        return consensusRepository.findByAnnotatorTaskId(taskId, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<ConsensusResponse> getConsensusByDataItem(Long dataItemId) {
        return consensusRepository.findByDataItemId(dataItemId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<ConsensusResponse> getConsensusByDataItem(Long dataItemId, Pageable pageable) {
        return consensusRepository.findByDataItemId(dataItemId, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<ConsensusResponse> getConsensusByAcceptance(Boolean isAccepted) {
        return consensusRepository.findByIsAccepted(isAccepted).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<ConsensusResponse> getConsensusByAcceptance(Boolean isAccepted, Pageable pageable) {
        return consensusRepository.findByIsAccepted(isAccepted, pageable)
                .map(this::mapToResponse);
    }

    @Transactional
    public ConsensusResponse updateConsensus(Long id, UpdateConsensusRequest request) {
        AnnotationConsensus consensus = consensusRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Consensus not found with id: " + id));

        validateConsensusWriteGate(consensus.getAnnotatorTask().getProject());

        if (request.getFinalResult() != null) {
            consensus.setFinalResult(request.getFinalResult());
        }
        if (request.getApproveRate() != null) {
            consensus.setApproveRate(request.getApproveRate());
        }
        if (request.getIsAccepted() != null) {
            consensus.setIsAccepted(request.getIsAccepted());
        }

        consensus.setDecidedAt(LocalDateTime.now());

        AnnotationConsensus updated = consensusRepository.save(consensus);
        log.info("Updated consensus {}", id);

        return mapToResponse(updated);
    }

    @Transactional
    public void deleteConsensus(Long id) {
        AnnotationConsensus consensus = consensusRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Consensus not found with id: " + id));

        consensusRepository.delete(consensus);
        log.info("Deleted consensus {}", id);
    }

    @Transactional(readOnly = true)
    public long countByTask(Long taskId) {
        return consensusRepository.countByAnnotatorTaskId(taskId);
    }

    @Transactional(readOnly = true)
    public long countByTaskAndAcceptance(Long taskId, Boolean isAccepted) {
        return consensusRepository.countByAnnotatorTaskIdAndIsAccepted(taskId, isAccepted);
    }

    private void validateConsensusWriteGate(Project project) {
        if (project == null) {
            throw new BadRequestException("Project is required to write consensus");
        }

        // Closed projects can always be adjudicated by manager/admin for finalization.
        if (isProjectClosed(project.getStatus())) {
            return;
        }

        List<ReviewTask> reviewTasks = reviewTaskRepository.findByProjectId(project.getId());
        boolean allCompleted = reviewTasks.stream()
                .allMatch(task -> task.getStatus() == ReviewTaskStatus.COMPLETED);

        if (!allCompleted) {
            throw new BadRequestException(
                    "Cannot create/update consensus before all review tasks are completed (or project is closed)");
        }
    }

    private boolean isProjectClosed(ProjectStatus status) {
        return status == ProjectStatus.ARCHIVED || status == ProjectStatus.DELETED;
    }

    private ConsensusResponse mapToResponse(AnnotationConsensus consensus) {
        ConsensusResponse response = new ConsensusResponse();
        response.setId(consensus.getId());
        response.setDataItemId(consensus.getDataItem().getId());
        response.setDataItemFileName(consensus.getDataItem().getFileName());
        response.setTaskId(consensus.getAnnotatorTask().getId());
        response.setFinalResult(consensus.getFinalResult());
        response.setApproveRate(consensus.getApproveRate());
        response.setIsAccepted(consensus.getIsAccepted());
        response.setDecidedAt(consensus.getDecidedAt());
        return response;
    }
}
