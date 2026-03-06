package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationConsensus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnnotationConsensusRepository extends JpaRepository<AnnotationConsensus, Long> {

    List<AnnotationConsensus> findByTaskId(Long taskId);

    Page<AnnotationConsensus> findByTaskId(Long taskId, Pageable pageable);

    List<AnnotationConsensus> findByDataItemId(Long dataItemId);

    Page<AnnotationConsensus> findByDataItemId(Long dataItemId, Pageable pageable);

    Optional<AnnotationConsensus> findByTaskIdAndDataItemId(Long taskId, Long dataItemId);

    List<AnnotationConsensus> findByIsAccepted(Boolean isAccepted);

    Page<AnnotationConsensus> findByIsAccepted(Boolean isAccepted, Pageable pageable);

    long countByTaskId(Long taskId);

    long countByTaskIdAndIsAccepted(Long taskId, Boolean isAccepted);
}
