package com.okli.request_service.repository;

import com.okli.request_service.entity.DirectionWork;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DirectionWorkRepository extends JpaRepository<DirectionWork, Long> {
    Page<DirectionWork> findByNameContainingIgnoreCase(String name, Pageable pageable);

    boolean existsByNameIgnoreCase(String trim);
}
