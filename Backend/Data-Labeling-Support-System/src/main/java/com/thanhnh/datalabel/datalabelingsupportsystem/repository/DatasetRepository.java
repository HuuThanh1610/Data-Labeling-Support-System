package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DatasetRepository extends JpaRepository<Dataset, Long> {
    @Query("SELECT d FROM Dataset d JOIN d.projects p WHERE p.id = :projectId AND d.isDeleted = false")
    List<Dataset> findByProjectIdAndIsDeletedFalse(@Param("projectId") Long projectId);
    
    Optional<Dataset> findByIdAndIsDeletedFalse(Long id);
    
    List<Dataset> findByIsDeletedFalse();
    
    @Query("SELECT d FROM Dataset d WHERE d.projects IS EMPTY AND d.isDeleted = false")
    List<Dataset> findByProjectIsNullAndIsDeletedFalse();
}
