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

        List<Review> findByAnnotationIdIn(List<Long> annotationIds);

        List<Review> findByAnnotationAnnotatorTaskProjectId(Long projectId);
}
