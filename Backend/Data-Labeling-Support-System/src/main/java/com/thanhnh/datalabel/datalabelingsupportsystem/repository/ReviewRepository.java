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
        List<Review> findByAnnotationId(Long annotationId);

        List<Review> findByReviewerId(Long reviewerId);

        List<Review> findByStatus(ReviewStatus status);

        List<Review> findByAnnotationIdIn(List<Long> annotationIds);

        @Query("""
                        SELECT r
                        FROM Review r
                        JOIN r.annotation a
                        WHERE a.annotator.id = :annotatorId
                          AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
                          AND a.annotatorTask.project.isDeleted = false
                        ORDER BY r.reviewedAt DESC
                        """)
        List<Review> findRejectedOrNeedFixByAnnotatorId(@Param("annotatorId") Long annotatorId);

        @Query("""
                        SELECT r
                        FROM Review r
                        JOIN r.annotation a
                        WHERE a.annotator.id = :annotatorId
                          AND a.annotatorTask.project.id = :projectId
                          AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
                          AND a.annotatorTask.project.isDeleted = false
                        ORDER BY r.reviewedAt DESC
                        """)
        List<Review> findRejectedOrNeedFixByAnnotatorIdAndProjectId(@Param("annotatorId") Long annotatorId,
                        @Param("projectId") Long projectId);

        @Query("""
                        SELECT r
                        FROM Review r
                        JOIN r.annotation a
                        WHERE r.reviewer.id = :reviewerId
                          AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
                          AND a.annotatorTask.project.isDeleted = false
                        ORDER BY r.reviewedAt DESC
                        """)
        List<Review> findRejectedOrNeedFixByReviewerId(@Param("reviewerId") Long reviewerId);

        @Query("""
                        SELECT r
                        FROM Review r
                        JOIN r.annotation a
                        WHERE r.reviewer.id = :reviewerId
                          AND a.annotatorTask.project.id = :projectId
                          AND r.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus.REJECTED
                          AND a.annotatorTask.project.isDeleted = false
                        ORDER BY r.reviewedAt DESC
                        """)
        List<Review> findRejectedOrNeedFixByReviewerIdAndProjectId(@Param("reviewerId") Long reviewerId,
                        @Param("projectId") Long projectId);

        // Đếm số review theo reviewer và dataset
        @Query("SELECT COUNT(r) FROM Review r JOIN r.annotation a WHERE r.reviewer.id = :reviewerId AND a.dataItem.dataset.id = :datasetId")
        long countByReviewerIdAndAnnotationDatasetId(@Param("reviewerId") Long reviewerId,
                        @Param("datasetId") Long datasetId);

        // Đếm số review theo reviewer, status và dataset
        @Query("SELECT COUNT(r) FROM Review r JOIN r.annotation a WHERE r.reviewer.id = :reviewerId AND r.status = :status AND a.dataItem.dataset.id = :datasetId")
        long countByReviewerIdAndStatusAndAnnotationDatasetId(@Param("reviewerId") Long reviewerId,
                        @Param("status") ReviewStatus status, @Param("datasetId") Long datasetId);

        // Tìm reviews theo reviewer, project và status (cần cho getApprovedReviews)
        List<Review> findByReviewerIdAndAnnotation_AnnotatorTask_ProjectIdAndStatus(
                        Long reviewerId, Long projectId, ReviewStatus status);

        List<Review> findByAnnotationAnnotatorTaskProjectId(Long projectId);
}
