package com.okli.request_service.dto.kafka;

public record ProductStockUpdateEvent(
        Long productId,
        Integer quantityChange
) {
}
