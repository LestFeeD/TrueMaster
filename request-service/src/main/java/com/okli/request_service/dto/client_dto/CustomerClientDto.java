package com.okli.request_service.dto.client_dto;

import java.math.BigDecimal;

public record CustomerClientDto(
        Long id,
        String name,
        String phoneClient,
        BigDecimal workDiscount,
        BigDecimal goodDiscount
) {

}
