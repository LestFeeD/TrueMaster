package com.okli.warehouse_service.dto.kafka;

public record ProductStockUpdateEvent(
        Long productId,
        Integer quantityChange
) {
}
