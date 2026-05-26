package com.okli.warehouse_service.dto.update;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyUpdateDto(
        BigDecimal purchasePrice,
        @Max(value = 99999, message = "Quantity must not exceed 5 digits")
        Integer quantity

) {

}
