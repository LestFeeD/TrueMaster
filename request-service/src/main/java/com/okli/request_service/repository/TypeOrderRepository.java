package com.okli.request_service.repository;

import com.okli.request_service.entity.TypeOrder;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TypeOrderRepository extends JpaRepository<TypeOrder, Long> {
}
