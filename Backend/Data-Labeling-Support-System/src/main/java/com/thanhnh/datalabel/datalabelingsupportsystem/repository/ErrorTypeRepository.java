package com.thanhnh.datalabel.datalabelingsupportsystem.repository;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ErrorType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ErrorTypeRepository extends JpaRepository<ErrorType, Long> {
    Optional<ErrorType> findByName(String name);

    boolean existsByName(String name);
}
