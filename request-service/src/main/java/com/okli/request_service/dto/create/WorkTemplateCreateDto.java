package com.okli.request_service.dto.create;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record WorkTemplateCreateDto(

        @NotNull(message = "Name is required")
        @Size(min = 1, max = 100, message = "Name must not exceed 100 characters")
        String name,

        @NotNull(message = "Direction work ID is required")
        Long directionWorkId,

        @NotNull(message = "Base price is required")
        @DecimalMin(value = "0.00", inclusive = false, message = "Base price must be greater than 0")
        @Digits(integer = 10, fraction = 2, message = "Base price must have up to 10 integer digits and 2 decimal places")
        BigDecimal basePrice
) {
}
