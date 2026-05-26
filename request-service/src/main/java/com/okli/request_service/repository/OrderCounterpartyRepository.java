package com.okli.request_service.repository;

import com.okli.request_service.entity.OrderCounterparty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderCounterpartyRepository extends JpaRepository<OrderCounterparty, Long>, JpaSpecificationExecutor<OrderCounterparty> {

    @Query("""
    SELECT o FROM OrderCounterparty o
    LEFT JOIN FETCH o.works w
    LEFT JOIN FETCH w.workTemplate wt
    LEFT JOIN FETCH wt.directionWork
    WHERE o.id = :id
""")
    Optional<OrderCounterparty> findByIdFull(@Param("id") Long id);

    @Query("SELECT COALESCE(SUM(w.price * w.quantity), 0) FROM Work w WHERE w.orderCounterparty.dateOrder BETWEEN :startDate AND :endDate")
    BigDecimal sumWorksBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query(value = "SELECT COALESCE(SUM(pm.quantity * p.retail_price), 0) " +
            "FROM product_material pm " +
            "JOIN product p ON pm.id_product = p.id " +
            "JOIN order_counterparty o ON pm.id_order = o.id " +
            "WHERE o.date_order BETWEEN :startDate AND :endDate",
            nativeQuery = true)
    BigDecimal sumMaterialsBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);


    @Query("SELECT COUNT(o) FROM OrderCounterparty o WHERE DATE(o.createdAt) = :date")
    long countByDate(@Param("date") LocalDate date);

    @Query("SELECT EXTRACT(MONTH FROM o.createdAt), COUNT(o) " +
            "FROM OrderCounterparty o " +
            "WHERE o.createdAt >= :start AND o.createdAt < :end " +
            "GROUP BY EXTRACT(MONTH FROM o.createdAt) " +
            "ORDER BY 1 ASC")
    List<Object[]> countOrdersByMonthBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
