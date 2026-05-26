package com.okli.user_service.dto;

import java.math.BigDecimal;

public record CustomerClientDto(
        Long id,
        String name,
        String phoneClient,
        BigDecimal workDiscount,
        BigDecimal goodDiscount
) {
}
