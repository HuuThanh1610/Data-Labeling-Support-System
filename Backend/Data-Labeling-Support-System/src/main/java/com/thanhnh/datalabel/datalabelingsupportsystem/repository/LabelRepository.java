package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Label;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabelRepository extends JpaRepository<Label, Long> {
    List<Label> findByLabelSchemaId(Long schemaId);
}
