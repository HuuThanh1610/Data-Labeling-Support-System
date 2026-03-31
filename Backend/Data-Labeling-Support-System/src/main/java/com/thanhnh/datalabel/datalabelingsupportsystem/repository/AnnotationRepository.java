package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnnotationRepository extends JpaRepository<Annotation, Long> {
  List<Annotation> findByAnnotatorTaskId(Long annotatorTaskId);

  Optional<Annotation> findByAnnotatorTaskIdAndDataItemId(Long annotatorTaskId, Long dataItemId);

  List<Annotation> findByAnnotatorId(Long annotatorId);

  List<Annotation> findByDataItemId(Long dataItemId);

  long countByAnnotatorTaskId(Long annotatorTaskId);

  List<Annotation> findByAnnotatorTaskProjectId(Long projectId);

  // Đếm số annotation theo dataset
  @Query("SELECT COUNT(a) FROM Annotation a WHERE a.dataItem.dataset.id = :datasetId")
  long countByDatasetId(@Param("datasetId") Long datasetId);

  // Đếm số annotation theo annotator và dataset
  @Query("SELECT COUNT(a) FROM Annotation a WHERE a.annotator.id = :annotatorId AND a.dataItem.dataset.id = :datasetId")
  long countByAnnotatorIdAndDatasetId(@Param("annotatorId") Long annotatorId, @Param("datasetId") Long datasetId);

  /**
   * Lấy annotations pending review cho reviewer trong project
   * - Annotations từ AnnotatorTask mà reviewer có ReviewTask
   * - Chưa có review HOẶC có review REJECTED (cần re-review)
  * - Chỉ từ tasks đã SUBMITTED hoặc RELABEL_SUBMITTED
   */
  @Query("""
      SELECT DISTINCT a
      FROM Annotation a
      JOIN a.annotatorTask at
      JOIN ReviewTask rt ON rt.annotatorTask.id = at.id
      WHERE rt.reviewer.id = :reviewerId
        AND at.project.id = :projectId
        AND at.project.isDeleted = false
        AND (
          at.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus.SUBMITTED
          OR at.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus.RELABEL_SUBMITTED
        )
        AND (
          NOT EXISTS (SELECT r FROM Review r WHERE r.annotation.id = a.id)
          OR EXISTS (
            SELECT r FROM Review r 
            WHERE r.annotation.id = a.id 
              AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
              AND NOT EXISTS (
                SELECT r2 FROM Review r2 
                WHERE r2.annotation.id = a.id 
                  AND r2.reviewedAt > r.reviewedAt
                  AND r2.status != com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
              )
          )
        )
      ORDER BY a.createdAt ASC
      """)
  List<Annotation> findPendingAnnotationsForReviewerInProject(
      @Param("reviewerId") Long reviewerId, 
      @Param("projectId") Long projectId);

  @Query("""
      SELECT a
      FROM Annotation a
      JOIN a.annotatorTask t
      WHERE (
            t.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus.SUBMITTED
         OR t.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus.RELABEL_SUBMITTED
      )
        AND t.project.isDeleted = false
      """)
  List<Annotation> findBySubmittedTaskStatus();

  @Query("""
      SELECT a
      FROM Annotation a
      WHERE a.annotatorTask.project.id = :projectId
        AND a.dataItem.id IN :dataItemIds
      """)
  List<Annotation> findByProjectIdAndDataItemIds(
      @Param("projectId") Long projectId,
      @Param("dataItemIds") List<Long> dataItemIds);

  @Query(value = """
      SELECT a
      FROM Annotation a
      JOIN a.annotatorTask at
      JOIN at.project p
      WHERE a.annotator.id = :annotatorId
        AND p.id = :projectId
        AND p.isDeleted = false
        AND EXISTS (
          SELECT 1
          FROM Review r
          WHERE r.annotation = a
            AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.APPROVED
            AND NOT EXISTS (
              SELECT 1
              FROM Review r2
              WHERE r2.annotation = a
                AND r2.reviewedAt > r.reviewedAt
            )
        )
      """, countQuery = """
      SELECT COUNT(a)
      FROM Annotation a
      JOIN a.annotatorTask at
      JOIN at.project p
      WHERE a.annotator.id = :annotatorId
        AND p.id = :projectId
        AND p.isDeleted = false
        AND EXISTS (
          SELECT 1
          FROM Review r
          WHERE r.annotation = a
            AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.APPROVED
            AND NOT EXISTS (
              SELECT 1
              FROM Review r2
              WHERE r2.annotation = a
                AND r2.reviewedAt > r.reviewedAt
            )
        )
      """)
  Page<Annotation> findApprovedByAnnotatorIdAndProjectId(
      @Param("annotatorId") Long annotatorId,
      @Param("projectId") Long projectId,
      Pageable pageable);
}
