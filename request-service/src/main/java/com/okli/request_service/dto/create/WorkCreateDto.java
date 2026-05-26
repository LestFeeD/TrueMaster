package com.okli.request_service.dto.create;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record WorkCreateDto(

        @NotNull(message = "Work template id is required")
        Long workTemplateId,

        @NotNull(message = "Price is required")
        BigDecimal price,

        @NotNull(message = "Quantity is required")
        Integer quantity,
        BigDecimal discount,

        @Size(max = 600, message = "Comment must not exceed 600 characters")
        String comment,

        @NotNull(message = "Masters list is required")
        Long workerId
) {

}