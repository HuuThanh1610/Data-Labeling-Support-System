package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExportConfigRepository extends JpaRepository<ExportConfig, Long> {
    List<ExportConfig> findByProjectId(Long projectId);
}
