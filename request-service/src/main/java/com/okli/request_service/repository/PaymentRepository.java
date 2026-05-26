package com.okli.request_service.repository;

import com.okli.request_service.entity.Model;
import com.okli.request_service.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {
    @Query("""
       SELECT COALESCE(SUM(p.amount),0)
       FROM Payment p
       WHERE p.orderCounterparty.id = :orderId
       """)
    BigDecimal getTotalPayment(Long orderId);

    // Сумма всех платежей за период
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.datePayment BETWEEN :startDate AND :endDate")
    BigDecimal sumPaymentsBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    // Сумма платежей по методу оплаты
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.paymentMethod.name = :methodName AND p.datePayment BETWEEN :startDate AND :endDate")
    BigDecimal sumByPaymentMethod(@Param("methodName") String methodName,
                                  @Param("startDate") LocalDate startDate,
                                  @Param("endDate") LocalDate endDate);
}
