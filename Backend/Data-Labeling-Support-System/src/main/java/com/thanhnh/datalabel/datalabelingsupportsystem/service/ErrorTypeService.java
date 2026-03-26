package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorStatsResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorTypeRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.review.ErrorTypeResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ErrorType;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ErrorTypeRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewErrorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ErrorTypeService {

    private final ErrorTypeRepository errorTypeRepository;
    private final ReviewErrorRepository reviewErrorRepository;

    /**
     * Get all error types
     */
    @Transactional(readOnly = true)
    public List<ErrorTypeResponse> getAllErrorTypes() {
        return errorTypeRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Create new error type
     */
    @Transactional
    public ErrorTypeResponse createErrorType(ErrorTypeRequest request) {
        // Check if error type with same name already exists
        if (errorTypeRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Error type with name '" + request.getName() + "' already exists");
        }

        ErrorType errorType = new ErrorType();
        errorType.setName(request.getName());
        errorType.setSeverity(request.getSeverity());

        ErrorType saved = errorTypeRepository.save(errorType);
        return mapToResponse(saved);
    }

    /**
     * Update error type
     */
    @Transactional
    public ErrorTypeResponse updateErrorType(Long id, ErrorTypeRequest request) {
        ErrorType errorType = errorTypeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Error type not found: " + id));

        // Check if name is being changed and if new name already exists
        if (!errorType.getName().equals(request.getName()) &&
                errorTypeRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Error type with name '" + request.getName() + "' already exists");
        }

        errorType.setName(request.getName());
        errorType.setSeverity(request.getSeverity());

        ErrorType updated = errorTypeRepository.save(errorType);
        return mapToResponse(updated);
    }

    /**
     * Delete error type
     */
    @Transactional
    public void deleteErrorType(Long id) {
        if (!errorTypeRepository.existsById(id)) {
            throw new IllegalArgumentException("Error type not found: " + id);
        }
        errorTypeRepository.deleteById(id);
    }

    /**
     * Map ErrorType entity to ErrorTypeResponse DTO
     */
    private ErrorTypeResponse mapToResponse(ErrorType errorType) {
        return ErrorTypeResponse.builder()
                .id(errorType.getId())
                .name(errorType.getName())
                .severity(errorType.getSeverity())
                .build();
    }
}
