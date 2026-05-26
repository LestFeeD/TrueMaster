package com.okli.warehouse_service.dto.response;

public record ProductListDtoResponse(
        Long id,
        String name,
        String unitMeasurement,
        String retailPrice,
        Integer quantity
) {
}
