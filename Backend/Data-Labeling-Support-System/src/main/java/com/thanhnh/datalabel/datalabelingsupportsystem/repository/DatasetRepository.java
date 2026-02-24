package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DatasetRepository extends JpaRepository<Dataset, Long> {
    List<Dataset> findByProjectIdAndIsDeletedFalse(Long projectId);
    
    Optional<Dataset> findByIdAndIsDeletedFalse(Long id);
    
    List<Dataset> findByIsDeletedFalse();
    
    List<Dataset> findByProjectIsNullAndIsDeletedFalse();
}
