package com.okli.request_service.repository;

import com.okli.request_service.entity.ProductMaterial;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ProductMaterialRepository extends JpaRepository<ProductMaterial, Long> {
    List<ProductMaterial> findProductMaterialByOrderCounterparty_Id(Long orderCounterpartyId);


    @Query("SELECT COALESCE(SUM(pm.quantity), 0) FROM ProductMaterial pm " +
            "WHERE pm.orderCounterparty.createdAt BETWEEN :start AND :end")
    Long sumSoldProductsByDateRange(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT pm.idProduct, SUM(pm.quantity) FROM ProductMaterial pm " +
            "WHERE pm.orderCounterparty.createdAt BETWEEN :start AND :end " +
            "GROUP BY pm.idProduct ORDER BY SUM(pm.quantity) DESC")
    List<Object[]> findTopProductSales(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end, Pageable pageable);
}
