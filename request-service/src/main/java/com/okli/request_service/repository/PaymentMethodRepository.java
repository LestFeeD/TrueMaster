package com.okli.request_service.repository;

import com.okli.request_service.entity.Payment;
import com.okli.request_service.entity.PaymentMethod;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, Long> {
}
