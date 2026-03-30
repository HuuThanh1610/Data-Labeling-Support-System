package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LabelRepository extends JpaRepository<Label, Long> {
    List<Label> findByLabelSchemaId(Long schemaId);

    Optional<Label> findByLabelSchemaIdAndLabelNameIgnoreCase(Long schemaId, String labelName);

    Optional<Label> findByIdAndCreatedById(Long id, Long createdById);

    boolean existsByIdAndCreatedById(Long id, Long createdById);

    List<Label> findByLabelSchemaIdAndCreatedById(Long schemaId, Long createdById);
}
