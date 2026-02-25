package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnnotationTaskRepository extends JpaRepository<AnnotationTask, Long> {
    List<AnnotationTask> findByProjectId(Long projectId);

    List<AnnotationTask> findByDatasetId(Long datasetId);

    List<AnnotationTask> findByStatus(TaskStatus status);

    List<AnnotationTask> findByProjectIdAndStatus(Long projectId, TaskStatus status);

    Optional<AnnotationTask> findFirstByProjectIdAndDatasetIdOrderByIdDesc(Long projectId, Long datasetId);
}
