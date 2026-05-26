package com.okli.request_service.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentOrderResponseDto(
        Long id,
        String paymentMethod,
        BigDecimal amount,
        String comment,
        LocalDate datePayment
) {
}
