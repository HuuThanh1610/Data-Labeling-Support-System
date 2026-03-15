package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByManagerIdAndIsDeletedFalse(Long managerId);
    
    List<Project> findByStatusAndIsDeletedFalse(ProjectStatus status);
    
    Optional<Project> findByIdAndIsDeletedFalse(Long id);
    
    List<Project> findByIsDeletedFalse();

    List<Project> findByStatusAndStartDateLessThanEqualAndIsDeletedFalse(ProjectStatus status, LocalDateTime startDate);
}
