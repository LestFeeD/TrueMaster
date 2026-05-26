package com.okli.request_service.dto.update;


import com.okli.request_service.entity.enums.DiscountType;
import jakarta.validation.constraints.Max;

import java.math.BigDecimal;

public record ProductMaterialUpdateDto(
        @Max(value = 999, message = "Quantity must not exceed 999")
        Integer quantity,
        DiscountType type,
        BigDecimal discount,
        Long productId
) {

}
