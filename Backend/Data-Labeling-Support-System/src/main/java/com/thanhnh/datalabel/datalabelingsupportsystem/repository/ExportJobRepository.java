package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportJob;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ExportJobStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExportJobRepository extends JpaRepository<ExportJob, Long> {
    List<ExportJob> findByProjectId(Long projectId);
    
    List<ExportJob> findByCreatedById(Long userId);
    
    List<ExportJob> findByStatus(ExportJobStatus status);
    
    List<ExportJob> findByProjectIdOrderByCreatedAtDesc(Long projectId);
}
