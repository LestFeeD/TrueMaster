package com.okli.request_service.dto.update;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;

public record WorkTemplateUpdateDto(

        String name,

        Long directionWorkId,

        @DecimalMin(value = "0.00", inclusive = false, message = "Base price must be greater than 0")
        @Digits(integer = 10, fraction = 2, message = "Base price must have up to 10 integer digits and 2 decimal places")
        BigDecimal basePrice
) {
}
