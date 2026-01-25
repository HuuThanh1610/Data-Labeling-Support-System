package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelingGuideline;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabelingGuidelineRepository extends JpaRepository<LabelingGuideline, Long> {
    List<LabelingGuideline> findByProjectId(Long projectId);
}
