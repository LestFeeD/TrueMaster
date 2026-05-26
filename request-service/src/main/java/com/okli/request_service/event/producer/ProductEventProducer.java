package com.okli.request_service.event.producer;

import com.okli.request_service.dto.kafka.ProductStockUpdateEvent;
import com.okli.request_service.properties.KafkaTopicsProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ProductEventProducer {

    private final KafkaTopicsProperties topics;
    private final KafkaTemplate<String, ProductStockUpdateEvent> kafkaTemplate;

    @Value("${app.kafka.topics.product-stock-updates}")
    private String stockTopic;

    public void sendStockUpdate(Long productId, Integer quantityChange) {

        ProductStockUpdateEvent event =
                new ProductStockUpdateEvent(productId, quantityChange);

        kafkaTemplate.send(stockTopic, event);
    }
}
