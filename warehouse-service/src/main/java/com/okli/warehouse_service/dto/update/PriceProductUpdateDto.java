package com.okli.warehouse_service.dto.update;

import java.math.BigDecimal;

public record PriceProductUpdateDto(
        Long id,
        BigDecimal retailPrice,
        BigDecimal purchasePrice
) {
}
