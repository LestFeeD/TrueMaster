package com.okli.warehouse_service.dto;

import java.math.BigDecimal;

public record ProductKafkaDto(
        Long id,
        String name,
        BigDecimal retailPrice,
        BigDecimal purchasePrice,
        String unitMeasurement
) {
}
