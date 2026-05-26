package com.okli.user_service.controller;

import com.okli.user_service.dto.CustomerClientDto;
import com.okli.user_service.dto.create.CounterpartyCreateDto;
import com.okli.user_service.dto.request.CounterpartyRequestDto;
import com.okli.user_service.dto.request.SupplierRequestDto;
import com.okli.user_service.dto.response.CounterpartyClientDto;
import com.okli.user_service.dto.response.CounterpartyResponseDto;
import com.okli.user_service.dto.response.DiscountCounterpartyResponseDto;
import com.okli.user_service.dto.response.page_response.PageCounterpartyResponseDto;
import com.okli.user_service.dto.response.page_response.PageSupplierResponseDto;
import com.okli.user_service.dto.update.CounterpartyUpdateDto;
import com.okli.user_service.service.CounterpartyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class CounterpartyController {
    private final CounterpartyService counterpartyService;

    public CounterpartyController(CounterpartyService counterpartyService) {
        this.counterpartyService = counterpartyService;
    }

    @GetMapping("/counterparties/search")
    public ResponseEntity<List<Long>> getCounterpartyIdsByName(@RequestParam("name") String namePart) {

        List<Long> list =  counterpartyService.getCounterpartyIdsByName(namePart);
        return ResponseEntity.ok(list);
    }

/*    @GetMapping("/order/{orderId}")
    public ResponseEntity<DiscountCounterpartyResponseDto> getDiscountCounterparty(@PathVariable("orderId") Long orderId)  {

        OrderInfoResponseDto orderInfoResponseDto =  orderService.getOrderById(orderId);
        return ResponseEntity.ok(orderInfoResponseDto);
    }*/

    @GetMapping("/order/customer/{orderId}")
    public ResponseEntity<CustomerClientDto> getCustomerByOrder(@PathVariable("orderId") Long orderId)  {

        CustomerClientDto customerClientDto =  counterpartyService.getCustomerByOrder(orderId);

        return ResponseEntity.ok(customerClientDto);
    }

    @PostMapping("/suppliers")
    public ResponseEntity<PageSupplierResponseDto> getSupplier(@RequestBody SupplierRequestDto requestDto)  {

        PageSupplierResponseDto supplier =  counterpartyService.getSupplier(requestDto);
        return ResponseEntity.ok(supplier);
    }

    @PostMapping("/counterparty/by-ids")
    public ResponseEntity<Map<Long, CustomerClientDto>> getCounterparty(@RequestBody List<Long> ids)  {

        Map<Long, CustomerClientDto> clientDtoMap =  counterpartyService.getCounterparty(ids);
        return ResponseEntity.ok(clientDtoMap);
    }

    @PostMapping("/counterparties")
    public ResponseEntity<PageCounterpartyResponseDto> getListCounterparty(@RequestBody CounterpartyRequestDto requestDto)  {

        PageCounterpartyResponseDto counterparty =  counterpartyService.getListCounterparty(requestDto);
        return ResponseEntity.ok(counterparty);
    }

    @GetMapping("/counterparty/{counterpartyId}")
    public ResponseEntity<CounterpartyResponseDto> getCounterpartyById(@PathVariable("counterpartyId") Long counterpartyId)  {

        CounterpartyResponseDto counterparty =  counterpartyService.getCounterpartyById(counterpartyId);
        return ResponseEntity.ok(counterparty);
    }

    @PostMapping("/counterparty")
    public ResponseEntity<Void> create(@RequestBody CounterpartyUpdateDto requestDto) {

        counterpartyService.create( requestDto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/counterparty/{counterpartyId}")
    public ResponseEntity<Void> update(@PathVariable("counterpartyId") Long counterpartyId, @RequestBody CounterpartyUpdateDto requestDto) {

        counterpartyService.update(requestDto, counterpartyId);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/counterparty/{counterpartyId}")
    public ResponseEntity<Void> delete(@PathVariable("counterpartyId") Long counterpartyId) {

        counterpartyService.delete(counterpartyId);

        return ResponseEntity.ok().build();
    }
}
