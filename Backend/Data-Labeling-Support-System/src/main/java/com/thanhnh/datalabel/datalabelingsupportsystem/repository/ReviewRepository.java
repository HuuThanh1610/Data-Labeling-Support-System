package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Review;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
        List<Review> findByAnnotationId(Long annotationId);

        List<Review> findByReviewerId(Long reviewerId);

        List<Review> findByAnnotationIdIn(List<Long> annotationIds);

        List<Review> findByAnnotationAnnotatorTaskProjectId(Long projectId);
}
