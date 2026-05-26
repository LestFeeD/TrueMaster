package com.okli.request_service.controller;

import com.okli.request_service.dto.client_dto.OrderClientDto;
import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.dto.request.OrdersRequestDto;
import com.okli.request_service.dto.response.ExistsResponse;
import com.okli.request_service.dto.response.OrderInfoResponseDto;
import com.okli.request_service.dto.response.StatusResponseDto;
import com.okli.request_service.dto.response.TypeResponseDto;
import com.okli.request_service.dto.response.page_response.PageOrderResponseDto;
import com.okli.request_service.dto.update.UpdateOrderDto;
import com.okli.request_service.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/statuses")
    public ResponseEntity<List<StatusResponseDto>> getStatuses()  {

        List<StatusResponseDto> statuses =  orderService.getStatuses();
        return ResponseEntity.ok(statuses);
    }
    @GetMapping("/types")
    public ResponseEntity<List<TypeResponseDto>> getTypes()  {

        List<TypeResponseDto> types =  orderService.getTypes();
        return ResponseEntity.ok(types);
    }

    @PostMapping("/order/ids")
    public Map<Long, OrderClientDto> getOrderByIds(@RequestBody Set<Long> orderIds) {
        return orderService.getOrderByIds(orderIds);
    }

    @PostMapping("/orders")
    public ResponseEntity<PageOrderResponseDto> getOrders(@RequestBody OrdersRequestDto requestDto)  {

        PageOrderResponseDto pageOrderResponseDto =  orderService.getOrders(requestDto);
        return ResponseEntity.ok(pageOrderResponseDto);
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<OrderInfoResponseDto> getOrderById(@PathVariable("orderId") Long orderId)  {

        OrderInfoResponseDto orderInfoResponseDto =  orderService.getOrderById(orderId);
        return ResponseEntity.ok(orderInfoResponseDto);
    }

    @GetMapping("/order/task/{orderId}")
    public ResponseEntity<OrderClientDto> getOrder(@PathVariable("orderId") Long orderId)  {

        OrderClientDto order =  orderService.getOrder(orderId);
        return ResponseEntity.ok(order);
    }

    @GetMapping("/order/task-bool/{orderId}")
    public ExistsResponse findOrderById(@PathVariable("orderId") Long orderId)  {

        return orderService.findOrderById(orderId);

    }

    @PostMapping("/order")
    public ResponseEntity<Void> create(@RequestBody CreateOrderFullDto dto) {
        orderService.createOrder(dto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/order/{orderId}")
    public ResponseEntity<Void> update(@PathVariable("orderId") Long orderId, @RequestBody UpdateOrderDto requestDto) {

        orderService.updateOrder(orderId, requestDto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/order/{orderId}")
    public ResponseEntity<Void> delete(@PathVariable("orderId") Long orderId) {

        orderService.deleteOrder(orderId);

        return ResponseEntity.ok().build();
    }
}
