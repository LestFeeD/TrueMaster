package com.okli.request_service.repository;

import com.okli.request_service.entity.EmployeeOrder;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeOrderRepository extends JpaRepository<EmployeeOrder, Long> {
}
