package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationConsensus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnnotationConsensusRepository extends JpaRepository<AnnotationConsensus, Long> {

    List<AnnotationConsensus> findByAnnotatorTaskId(Long annotatorTaskId);

    Optional<AnnotationConsensus> findByAnnotatorTaskIdAndDataItemId(Long annotatorTaskId, Long dataItemId);

    Page<AnnotationConsensus> findByIsAccepted(Boolean isAccepted, Pageable pageable);

    @Query("""
            SELECT COUNT(c) > 0
            FROM AnnotationConsensus c
            WHERE c.annotatorTask.project.id = :projectId
            """)
    boolean existsByProjectId(@Param("projectId") Long projectId);
}
