package com.okli.user_service.client;

import com.okli.user_service.dto.response.ExistsResponse;
import com.okli.user_service.dto.response.OrderClientDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;
import java.util.Set;

@FeignClient(
        name = "request-service",
        url = "${request-service.service.url}",
        configuration = FeignConfig.class
)
public interface OrderClient {

    @GetMapping("/order/task-bool/{orderId}")
    ExistsResponse getExistOrderById(@PathVariable Long orderId);

    @PostMapping("/order/ids")
    Map<Long, OrderClientDto> getOrderByIds(@RequestBody Set<Long> orderIds);
}
