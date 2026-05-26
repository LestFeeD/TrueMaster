package com.okli.warehouse_service.dto.request;

import jakarta.validation.constraints.NotNull;

public record UnitMeasurementRequestDto(

        @NotNull
        Long id,

        @NotNull
        String name
) {
}
