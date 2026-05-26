package com.okli.warehouse_service.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SupplyListResponseDto(
        Long id,
        String invoiceNumber,
        LocalDate dateSupplies,
        String transportExploits,
        CounterpartyClientDto counterpartyClientDto,
        String comment,
        BigDecimal sum

) {
}
