package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.CreateLabelRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.label.LabelResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabelService {
    private final LabelRepository labelRepository;
    private final LabelSchemaRepository labelSchemaRepository;

    @Transactional
    public LabelResponse createLabel(Long schemaId, CreateLabelRequest request) {
        LabelSchema schema = labelSchemaRepository.findById(schemaId)
                .orElseThrow(() -> new RuntimeException("Label schema not found with id: " + schemaId));

        Label label = new Label();
        label.setLabelSchema(schema);
        label.setLabelName(request.getLabelName());
        label.setCreatedBy(resolveCurrentUser().orElse(schema.getProject().getManager()));
        
        Label savedLabel = labelRepository.save(label);
        return mapToResponse(savedLabel);
    }

    @Transactional(readOnly = true)
    public List<LabelResponse> getLabelsBySchema(Long schemaId) {
        return labelRepository.findByLabelSchemaId(schemaId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public LabelResponse getLabelById(Long id) {
        Label label = labelRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Label not found with id: " + id));
        return mapToResponse(label);
    }

    private LabelResponse mapToResponse(Label label) {
        return new LabelResponse(
                label.getId(),
                label.getLabelSchema().getId(),
                label.getLabelName(),
                label.getCreatedBy() != null ? label.getCreatedBy().getId() : null
        );
    }

    private java.util.Optional<User> resolveCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return java.util.Optional.empty();
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof User user) {
            return java.util.Optional.of(user);
        }

        return java.util.Optional.empty();
    }
}
