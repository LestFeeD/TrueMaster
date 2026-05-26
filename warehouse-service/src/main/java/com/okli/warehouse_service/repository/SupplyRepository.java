package com.okli.warehouse_service.repository;

import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.entity.Supply;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Repository
public interface SupplyRepository extends JpaRepository<Supply, Long>, JpaSpecificationExecutor<Supply> {

    List<Supply> findBySupplyEntryId(Long supplyEntryId);

    @Query("SELECT COALESCE(SUM(sp.amount), 0) FROM SupplyPayment sp WHERE sp.datePayment BETWEEN :startDate AND :endDate")
    BigDecimal sumSupplyPaymentsBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT s.supplyEntry.id, SUM(s.purchasePrice * s.quantity) FROM Supply s WHERE s.supplyEntry.id IN :supplyEntryIds GROUP BY s.supplyEntry.id")
    List<Object[]> getTotalAmountsBySupplyEntryIds(@Param("supplyEntryIds") List<Long> supplyEntryIds);}
