package com.okli.warehouse_service.dto.create;

import com.okli.warehouse_service.dto.request.UnitMeasurementRequestDto;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductCreateDto(

        @NotNull
        @Size(max = 120, message = "Name must not exceed 120 characters")
        String name,
        UnitMeasurementRequestDto unitMeasurementRequestDto,

        @NotNull(message = "Retail price is required")
        @DecimalMin(value = "0.0", inclusive = true, message = "Retail price must be greater than or equal to 0")
        BigDecimal retailPrice,

        @NotNull(message = "Purchase price is required")
        @DecimalMin(value = "0.0", inclusive = true, message = "Purchase price must be greater than or equal to 0")
        BigDecimal purchasePrice,

        @Size(max = 600, message = "Description must not exceed 600 characters")
        String description
) {
}
