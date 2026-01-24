package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabelSchemaRepository extends JpaRepository<LabelSchema, Long> {
    List<LabelSchema> findByProjectId(Long projectId);
    
    List<LabelSchema> findByProjectIdAndIsActiveTrue(Long projectId);
}
