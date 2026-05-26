package com.okli.request_service.dto.update;

import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PaymentUpdateDto(
        @Size(max = 600, message = "Comment must not exceed 600 characters")
        String comment,
        LocalDate datePayment
) {

}
