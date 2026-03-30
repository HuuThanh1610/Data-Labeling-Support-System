package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewError;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewErrorId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewErrorRepository extends JpaRepository<ReviewError, ReviewErrorId> {
        List<ReviewError> findByReviewId(Long reviewId);

        @Query("SELECT re FROM ReviewError re WHERE re.review.annotation.annotatorTask.project.id = :projectId")
        List<ReviewError> findByProjectId(@Param("projectId") Long projectId);

        @Query("SELECT re FROM ReviewError re WHERE re.review.annotation.annotator.id = :annotatorId")
        List<ReviewError> findByAnnotatorId(@Param("annotatorId") Long annotatorId);

        @Query("SELECT re.errorType.id as errorTypeId, re.errorType.name as errorTypeName, " +
                        "re.errorType.severity as severity, COUNT(re) as count " +
                        "FROM ReviewError re " +
                        "WHERE re.review.annotation.annotatorTask.project.id = :projectId " +
                        "GROUP BY re.errorType.id, re.errorType.name, re.errorType.severity " +
                        "ORDER BY count DESC")
        List<Object[]> getErrorStatsByProject(@Param("projectId") Long projectId);

        @Query("SELECT re.errorType.id as errorTypeId, re.errorType.name as errorTypeName, " +
                        "re.errorType.severity as severity, COUNT(re) as count " +
                        "FROM ReviewError re " +
                        "WHERE re.review.annotation.annotator.id = :annotatorId " +
                        "GROUP BY re.errorType.id, re.errorType.name, re.errorType.severity " +
                        "ORDER BY count DESC")
        List<Object[]> getErrorStatsByAnnotator(@Param("annotatorId") Long annotatorId);
}
