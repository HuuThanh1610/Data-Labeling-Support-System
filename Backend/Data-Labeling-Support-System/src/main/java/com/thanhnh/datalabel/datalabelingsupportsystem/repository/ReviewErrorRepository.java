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

}
