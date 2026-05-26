package com.okli.request_service.dto.update;

import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record UpdateOrderDto(
        LocalDate dateOrder,
        @Size(max = 600, message = "Order description must not exceed 600 characters")
        String orderDescription,
        @Size(max = 600, message = "Reason order description must not exceed 600 characters")
        String reasonOrder,
        @Size(max = 600, message = "Product condition must not exceed 600 characters")
        String productCondition,
        @Size(max = 600, message = "Note must not exceed 600 characters")
        String note,
        Long idTypeOrder,
        Long idStatus,
        Long counterpartyId,
        LocalDate lastDay,
        List<Long> idsMarks,
        List<Long> idsModel
) {
}
