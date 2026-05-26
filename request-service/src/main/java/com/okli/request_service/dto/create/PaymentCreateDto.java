package com.okli.request_service.dto.create;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentCreateDto(
        @Digits(integer = 10, fraction = 2,
                message = "Amount must have up to 10 integer digits and 2 decimal places")
        BigDecimal amount,
        @NotNull(message = "Payment method is required")
        Long idPaymentMethod,
        @Size(max = 600, message = "Comment must not exceed 600 characters")
        String comment,
        @NotNull(message = "Payment date is required")
        LocalDate datePayment

) {
}
