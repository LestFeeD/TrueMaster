package com.okli.warehouse_service.dto.create;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyCreateDto(

        @NotNull(message = "Product is required")
        Long productId,

        @NotNull(message = "Purchase price is required")
        BigDecimal purchasePrice,

        @Max(value = 99999, message = "Quantity must not exceed 5 digits")
        Integer quantity
) {
}
