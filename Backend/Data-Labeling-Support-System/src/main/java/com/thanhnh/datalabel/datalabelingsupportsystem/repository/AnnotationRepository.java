package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Annotation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnotationRepository extends JpaRepository<Annotation, Long> {
    List<Annotation> findByTaskId(Long taskId);

    List<Annotation> findByAnnotatorId(Long annotatorId);

    List<Annotation> findByDataItemId(Long dataItemId);

    long countByTaskId(Long taskId);
}
