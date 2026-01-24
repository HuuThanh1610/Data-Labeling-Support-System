package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DataItemRepository extends JpaRepository<DataItem, Long> {
    List<DataItem> findByDatasetIdAndIsDeletedFalse(Long datasetId);
    
    Optional<DataItem> findByIdAndIsDeletedFalse(Long id);
}
