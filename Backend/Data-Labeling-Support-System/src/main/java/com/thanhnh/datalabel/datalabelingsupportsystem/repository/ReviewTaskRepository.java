package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewTaskRepository extends JpaRepository<ReviewTask, Long> {

    // Tìm tất cả task của một reviewer
    List<ReviewTask> findByReviewerId(Long reviewerId);

    // Tìm task của reviewer theo status
    List<ReviewTask> findByReviewerIdAndStatus(Long reviewerId, ReviewTaskStatus status);

    // Tìm task theo annotator task
    List<ReviewTask> findByAnnotatorTaskId(Long annotatorTaskId);

    // Đếm số task của reviewer theo status
    @Query("SELECT COUNT(rt) FROM ReviewTask rt WHERE rt.reviewer.id = :reviewerId AND rt.status = :status")
    long countByReviewerIdAndStatus(@Param("reviewerId") Long reviewerId, @Param("status") ReviewTaskStatus status);

    // Tìm task sắp đến hạn của reviewer
    @Query("SELECT rt FROM ReviewTask rt WHERE rt.reviewer.id = :reviewerId AND rt.status IN ('ASSIGNED', 'IN_PROGRESS') AND rt.dueDate < CURRENT_TIMESTAMP ORDER BY rt.dueDate ASC")
    List<ReviewTask> findOverdueTasksByReviewer(@Param("reviewerId") Long reviewerId);

    // Tìm review task theo project (thông qua annotator task)
    @Query("SELECT rt FROM ReviewTask rt WHERE rt.annotatorTask.project.id = :projectId")
    List<ReviewTask> findByProjectId(@Param("projectId") Long projectId);

    // Tìm review task của reviewer có annotator task đang chờ review (SUBMITTED)
    @Query("SELECT rt FROM ReviewTask rt WHERE rt.reviewer.id = :reviewerId AND rt.annotatorTask.status = :annotatorStatus")
    List<ReviewTask> findByReviewerIdAndAnnotatorTaskStatus(
            @Param("reviewerId") Long reviewerId,
            @Param("annotatorStatus") AnnotatorTaskStatus annotatorStatus);
}
