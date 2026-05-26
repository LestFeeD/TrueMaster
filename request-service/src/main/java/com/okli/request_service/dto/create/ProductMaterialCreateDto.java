package com.okli.request_service.dto.create;

import com.okli.request_service.entity.enums.DiscountType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ProductMaterialCreateDto(
        @NotNull(message = "Product id is required")
        Long productId,
        @Max(value = 999, message = "Quantity must not exceed 999")
        Integer quantity,
        DiscountType type,
        BigDecimal discount
) {
}
