package com.okli.request_service.repository;

import com.okli.request_service.entity.MarkOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;


public interface MarkOrderRepository extends JpaRepository<MarkOrder, Long> {

    List<MarkOrder> findByOrderCounterpartyId(Long orderId);

    @Modifying
    @Transactional
    @Query(
            value = "DELETE FROM mark_order WHERE id_mark = :markId AND id_order = :orderId",
            nativeQuery = true
    )
    void deleteByOrderIdAndMarkId(@Param("orderId") Long orderId, @Param("markId") Long markId);

    void deleteByOrderCounterpartyId(Long orderId);


}
