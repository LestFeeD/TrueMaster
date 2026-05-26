package com.okli.warehouse_service.event.consumer;

import com.okli.warehouse_service.dto.kafka.ProductStockUpdateEvent;
import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ProductListener {
    private final ProductRepository productRepository;

    @KafkaListener(topics = "${app.kafka.topics.product-stock-updates}", groupId = "warehouse-group")
    public void handleStockUpdate(ProductStockUpdateEvent event) {

        Product product = productRepository
                .findById(event.productId())
                .orElseThrow();

        int newStock = product.getQuantity() + event.quantityChange();

        if (newStock < 0) {
            throw new IllegalStateException("Stock cannot be negative");
        }

        product.setQuantity(newStock);
        productRepository.save(product);
    }
}
