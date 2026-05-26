package com.okli.request_service.repository;

import com.okli.request_service.entity.Work;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;

public interface WorkRepository extends JpaRepository<Work, Long> {
    List<Work> findWorksByOrderCounterparty_Id(Long orderCounterpartyId);

    @Query("""
       SELECT COALESCE(SUM(w.price * w.quantity - COALESCE(w.discount,0)),0)
       FROM Work w
       WHERE w.orderCounterparty.id = :orderId
       """)
    BigDecimal getTotalAmount(Long orderId);

}
