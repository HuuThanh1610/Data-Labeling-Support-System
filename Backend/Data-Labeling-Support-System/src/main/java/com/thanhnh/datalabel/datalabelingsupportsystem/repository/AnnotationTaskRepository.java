package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotationTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnnotationTaskRepository extends JpaRepository<AnnotationTask, Long> {
        List<AnnotationTask> findByProjectId(Long projectId);

        List<AnnotationTask> findByDatasetId(Long datasetId);

        List<AnnotationTask> findByDatasetIdAndLabelSchemaId(Long datasetId, Long labelSchemaId);

        Optional<AnnotationTask> findByProjectIdAndDatasetIdAndLabelSchemaId(Long projectId, Long datasetId,
                        Long labelSchemaId);

        List<AnnotationTask> findByProjectIdAndDatasetId(Long projectId, Long datasetId);

        List<AnnotationTask> findByStatus(TaskStatus status);

        List<AnnotationTask> findByProjectIdAndStatus(Long projectId, TaskStatus status);

        Optional<AnnotationTask> findFirstByProjectIdAndDatasetIdOrderByIdDesc(Long projectId, Long datasetId);

        @Query("""
                        SELECT DISTINCT t
                        FROM AnnotationTask t
                        JOIN ProjectMember pm ON pm.project.id = t.project.id
                        WHERE pm.user.id = :annotatorId
                          AND pm.projectRole = com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.ANNOTATOR
                          AND pm.isActive = true
                          AND t.project.isDeleted = false
                          AND t.status != com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus.DELETED
                        """)
        List<AnnotationTask> findByAnnotatorId(@Param("annotatorId") Long annotatorId);

        @Query("""
                        SELECT DISTINCT t
                        FROM AnnotationTask t
                        JOIN Annotation a ON a.task.id = t.id
                        JOIN Review r ON r.annotation.id = a.id
                        WHERE r.reviewer.id = :reviewerId
                          AND t.project.isDeleted = false
                          AND t.status != com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus.DELETED
                        """)
        List<AnnotationTask> findByReviewerId(@Param("reviewerId") Long reviewerId);

        @Query("""
                        SELECT DISTINCT t
                        FROM AnnotationTask t
                        JOIN ProjectMember pm ON pm.project.id = t.project.id
                        WHERE pm.user.id = :annotatorId
                          AND pm.projectRole = com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole.ANNOTATOR
                          AND pm.isActive = true
                          AND t.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus.DELETED
                        """)
        List<AnnotationTask> findDeletedByAnnotatorId(@Param("annotatorId") Long annotatorId);

        @Query("SELECT DISTINCT t FROM AnnotationTask t JOIN Annotation a ON a.task.id = t.id JOIN Review r ON r.annotation.id = a.id WHERE r.reviewer.id = :reviewerId AND t.status = com.thanhnh.datalabel.datalabelingsupportsystem.model.TaskStatus.DELETED")
        List<AnnotationTask> findDeletedByReviewerId(@Param("reviewerId") Long reviewerId);
}
