package com.okli.warehouse_service.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyResponseDto(
        Long id,
        ProductSupResponseDto productSupResponseDto,
        BigDecimal purchasePrice,
        Integer quantity,
        BigDecimal sum
) {
}
