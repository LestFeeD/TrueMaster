package com.okli.warehouse_service.repository;

import com.okli.warehouse_service.dto.ProductKafkaDto;
import com.okli.warehouse_service.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {


    @Query(
            value = """
            SELECT   p.id AS id,
                    p.name AS name,
                   p.retail_price AS retailPrice,
                p.purchase_price AS purchasePrice,
                    um.name AS  unitMeasurement
            FROM product p
            JOIN unit_measurement um ON um.id = p.id_unit_measurement
            WHERE p.id = :id
            """,
            nativeQuery = true
    )
    ProductKafkaDto findProductDtoByProductId(@Param("id") Long productId);

    @Query(
            value = """
        SELECT p.id AS id,
               p.name AS name,
               p.retail_price AS retailPrice,
                p.purchase_price AS purchasePrice,
               um.name AS unitMeasurement
        FROM product p
        JOIN unit_measurement um ON um.id = p.id_unit_measurement
        WHERE p.id IN :ids
    """,
            nativeQuery = true
    )
    List<ProductKafkaDto> findProductDtoByProductIds(@Param("ids") List<Long> productIds);

    boolean existsByNameIgnoreCase(String trim);
}
