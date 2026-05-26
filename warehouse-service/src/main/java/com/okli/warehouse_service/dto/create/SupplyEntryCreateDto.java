package com.okli.warehouse_service.dto.create;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyEntryCreateDto(
        @Size(max = 15, message = "Invoice number must not exceed 15 characters")
        String invoiceNumber,
        LocalDate dateSupplies,

        @NotNull(message = "Counterparty is required")
        Long counterpartyId,
        BigDecimal transportExploits,
        String comment,
        SupplyCreateDto supplyCreateDto,
        PaymentCreateDto paymentCreateDto
) {
}
