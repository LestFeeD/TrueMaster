package com.okli.warehouse_service.client;

import com.okli.warehouse_service.dto.response.CounterpartyClientDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;


@FeignClient(
        name = "user-service",
        url = "${user-service.service.url}",
        configuration = FeignConfig.class
)
public interface CounterpartyClient {

    @PostMapping("/counterparty/by-ids")
    Map<Long, CounterpartyClientDto> getCounterpartyMapByIds(@RequestBody List<Long> counterpartyIds);

    @GetMapping("/counterparty/{id}")
    CounterpartyClientDto getCounterpartyById(@PathVariable Long id);


}
