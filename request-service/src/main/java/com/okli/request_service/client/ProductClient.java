package com.okli.request_service.client;

import com.okli.request_service.dto.client_dto.ProductClientDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@FeignClient(
        name = "warehouse-service",
        url = "${warehouse-service.service.url}"
)
public interface ProductClient {
    @GetMapping("/products/by-material/{productId}")
    ProductClientDto getProductByProductMaterials(@PathVariable("productId") Long productId);

    @PostMapping("/products/by-materials")
    Map<Long, ProductClientDto> getProductsByMaterials(
            @RequestBody List<Long> productIds
    );

    @GetMapping("/dashboard/supplies")
    BigDecimal getSuppliesSum(@RequestParam LocalDate startDate, @RequestParam LocalDate endDate);


}
