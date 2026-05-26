package com.okli.warehouse_service.dto.response;

import java.math.BigDecimal;

public record ProductSupResponseDto(
        Long id,
        String name,
        BigDecimal retailPrice,
        UnitMeasurementResponseDto unitMeasurementResponseDto
) {
}
