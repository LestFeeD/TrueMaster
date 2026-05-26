package com.okli.request_service.dto.create;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateOrderFullDto {
    private OrderCreateDto order;
    private CounterpartyOrderDto counterparty;
}
