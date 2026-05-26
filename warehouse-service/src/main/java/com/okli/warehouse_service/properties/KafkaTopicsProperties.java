package com.okli.warehouse_service.properties;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@ConfigurationProperties(prefix = "app.kafka.topics")
@Component
@Getter
@Setter
public class KafkaTopicsProperties {

    private String userEvents;
    private String orderEvents;
    private String warehouseEvents;
}
