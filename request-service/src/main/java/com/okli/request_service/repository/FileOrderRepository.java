package com.okli.request_service.repository;

import com.okli.request_service.entity.FileOrder;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileOrderRepository extends JpaRepository<FileOrder, Long> {
}
