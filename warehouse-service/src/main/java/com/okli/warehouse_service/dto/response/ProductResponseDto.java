package com.okli.warehouse_service.dto.response;

import java.math.BigDecimal;

public record ProductResponseDto(

        String name,
        WarehouseResponseDto warehouseResponseDto,
        Integer quantity,
        UnitMeasurementResponseDto unitMeasurementResponseDto,
        BigDecimal retailPrice,
        BigDecimal purchasePrice,
        String description,
        ImageProductResponseDto imageProductResponseDto
) {
}
