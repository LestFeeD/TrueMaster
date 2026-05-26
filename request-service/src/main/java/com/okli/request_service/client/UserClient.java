package com.okli.request_service.client;

import com.okli.request_service.dto.client_dto.CounterpartyClientDto;
import com.okli.request_service.dto.client_dto.CustomerClientDto;
import com.okli.request_service.dto.client_dto.EmployeeClientDto;
import com.okli.request_service.dto.response.stats.MonthlyStat;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@FeignClient(
        name = "user-service",
        url = "${user-service.service.url}",
        configuration = FeignConfig.class
)
public interface UserClient {
    @GetMapping("/employee/by-work/{workId}")
    EmployeeClientDto getEmployeeByWork(@PathVariable Long workId);

    @PostMapping("/employee/by-ids")
    Map<Long, EmployeeClientDto> getEmployeesByIds(@RequestBody List<Long> ids);

    @GetMapping("/order/customer/{orderId}")
    CustomerClientDto getCustomerByOrderId(@PathVariable Long orderId);

    @GetMapping("/registration-date")
    Long getRegistrationDate(@RequestParam LocalDate date);


    @GetMapping("/counterparties/search")
    List<Long> getClientIdsByName(@RequestParam("name") String clientName);

    @PostMapping("counterparty/by-ids")
    Map<Long, CustomerClientDto> getCustomersByIds(
            @RequestBody List<Long> ids
    );

    @PostMapping("/add-employee/{orderId}")
    void addEmployeeInOrder(@RequestBody Set<Long> ids,  @PathVariable Long orderId);

    @PostMapping("/add-employee/{orderId}")
    void addCounterpartyInWork(@RequestBody Set<Long> ids,  @PathVariable Long orderId);

    @PostMapping("/add-counterParty/{orderId}")
    void addCounterpartyInOrder(@RequestBody Long counterPartyId,  @PathVariable Long orderId);

    @GetMapping("/employees-count")
    List<MonthlyStat> getVisitsCountForDate(@RequestParam LocalDateTime start, @RequestParam LocalDateTime end);
}
