package com.okli.warehouse_service.dto.update;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyEntryUpdateDto(
        @DecimalMin(value = "0.00", inclusive = true,
                message = "Transport exploits must be greater than or equal to 0")
        @Digits(integer = 10, fraction = 2,
                message = "Transport exploits must have up to 10 integer digits and 2 decimal places")
        BigDecimal transportExploits,
        String comment,
        Long counterPartyId,
        String invoiceNumber,
        LocalDate dateSupplies
) {
}
