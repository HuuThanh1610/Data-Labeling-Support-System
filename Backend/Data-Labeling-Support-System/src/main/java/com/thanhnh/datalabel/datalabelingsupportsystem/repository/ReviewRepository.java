package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    @Query("""
            SELECT r
            FROM Review r
            WHERE r.annotation.id = :annotationId
            ORDER BY r.reviewedAt ASC
            """)
    List<Review> findByAnnotationId(@Param("annotationId") Long annotationId);

    List<Review> findByReviewerId(Long reviewerId);

    List<Review> findByStatus(ReviewStatus status);

    @Query("""
            SELECT r
            FROM Review r
            JOIN r.annotation a
            WHERE a.annotator.id = :annotatorId
              AND r.status IN (com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED,
                               com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.NEED_FIX)
              AND a.task.project.isDeleted = false
            ORDER BY r.reviewedAt DESC
            """)
    List<Review> findRejectedOrNeedFixByAnnotatorId(@Param("annotatorId") Long annotatorId);

    @Query("""
            SELECT r
            FROM Review r
            JOIN r.annotation a
            WHERE a.annotator.id = :annotatorId
              AND a.task.project.id = :projectId
              AND r.status IN (com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED,
                               com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.NEED_FIX)
              AND a.task.project.isDeleted = false
            ORDER BY r.reviewedAt DESC
            """)
    List<Review> findRejectedOrNeedFixByAnnotatorIdAndProjectId(@Param("annotatorId") Long annotatorId,
            @Param("projectId") Long projectId);

    @Query("""
            SELECT r
            FROM Review r
            JOIN r.annotation a
            WHERE r.reviewer.id = :reviewerId
              AND r.status IN (com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED,
                               com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.NEED_FIX)
              AND a.task.project.isDeleted = false
            ORDER BY r.reviewedAt DESC
            """)
    List<Review> findRejectedOrNeedFixByReviewerId(@Param("reviewerId") Long reviewerId);

    @Query("""
            SELECT r
            FROM Review r
            JOIN r.annotation a
            WHERE r.reviewer.id = :reviewerId
              AND a.task.project.id = :projectId
              AND r.status IN (com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED,
                               com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.NEED_FIX)
              AND a.task.project.isDeleted = false
            ORDER BY r.reviewedAt DESC
            """)
    List<Review> findRejectedOrNeedFixByReviewerIdAndProjectId(@Param("reviewerId") Long reviewerId,
            @Param("projectId") Long projectId);
}
