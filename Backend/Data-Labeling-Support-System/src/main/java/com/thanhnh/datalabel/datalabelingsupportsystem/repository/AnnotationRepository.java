package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnotationRepository extends JpaRepository<Annotation, Long> {
  List<Annotation> findByAnnotatorTaskId(Long annotatorTaskId);

  List<Annotation> findByAnnotatorId(Long annotatorId);

  List<Annotation> findByDataItemId(Long dataItemId);

  long countByAnnotatorTaskId(Long annotatorTaskId);

  // Đếm số annotation theo dataset
  @Query("SELECT COUNT(a) FROM Annotation a WHERE a.dataItem.dataset.id = :datasetId")
  long countByDatasetId(@Param("datasetId") Long datasetId);

  // Đếm số annotation theo annotator và dataset
  @Query("SELECT COUNT(a) FROM Annotation a WHERE a.annotator.id = :annotatorId AND a.dataItem.dataset.id = :datasetId")
  long countByAnnotatorIdAndDatasetId(@Param("annotatorId") Long annotatorId, @Param("datasetId") Long datasetId);

  @Query("""
      SELECT a
      FROM Annotation a
      JOIN a.annotatorTask t
      WHERE t.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus.SUBMITTED
        AND t.project.isDeleted = false
      """)
  List<Annotation> findBySubmittedTaskStatus();
}
