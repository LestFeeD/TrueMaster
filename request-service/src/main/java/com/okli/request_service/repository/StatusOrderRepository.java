package com.okli.request_service.repository;

import com.okli.request_service.entity.StatusOrder;
import com.okli.request_service.entity.TypeOrder;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StatusOrderRepository extends JpaRepository<StatusOrder, Long> {
}
