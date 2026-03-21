package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnotatorTaskRepository extends JpaRepository<AnnotatorTask, Long> {

    // Tìm tất cả task của một annotator
    List<AnnotatorTask> findByAnnotatorId(Long annotatorId);

    // Tìm task của annotator theo status
    List<AnnotatorTask> findByAnnotatorIdAndStatus(Long annotatorId, AnnotatorTaskStatus status);

    // Tìm task của annotator theo project
    List<AnnotatorTask> findByAnnotatorIdAndProjectId(Long annotatorId, Long projectId);

    // Tìm task theo project
    List<AnnotatorTask> findByProjectId(Long projectId);

    // Tìm task theo dataset
    List<AnnotatorTask> findByDatasetId(Long datasetId);

    List<AnnotatorTask> findByProjectIdAndDatasetId(Long projectId, Long datasetId);

    // Đếm số task của annotator theo status
    @Query("SELECT COUNT(at) FROM AnnotatorTask at WHERE at.annotator.id = :annotatorId AND at.status = :status")
    long countByAnnotatorIdAndStatus(@Param("annotatorId") Long annotatorId,
            @Param("status") AnnotatorTaskStatus status);

    // Tìm task sắp đến hạn của annotator
    @Query("SELECT at FROM AnnotatorTask at WHERE at.annotator.id = :annotatorId AND at.status IN ('ASSIGNED', 'IN_PROGRESS') AND at.dueDate < CURRENT_TIMESTAMP ORDER BY at.dueDate ASC")
    List<AnnotatorTask> findOverdueTasksByAnnotator(@Param("annotatorId") Long annotatorId);
}
