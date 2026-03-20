package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DataItemRepository extends JpaRepository<DataItem, Long> {
    List<DataItem> findByDatasetIdAndIsDeletedFalse(Long datasetId);

    Page<DataItem> findByDatasetIdAndIsDeletedFalse(Long datasetId, Pageable pageable);

    long countByDatasetIdAndIsDeletedFalse(Long datasetId);

    Optional<DataItem> findByIdAndIsDeletedFalse(Long id);
}
