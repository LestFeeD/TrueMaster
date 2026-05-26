package com.okli.warehouse_service.repository;

import com.okli.warehouse_service.entity.SupplyPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SupplyPaymentRepository extends JpaRepository<SupplyPayment, Long> {
}
