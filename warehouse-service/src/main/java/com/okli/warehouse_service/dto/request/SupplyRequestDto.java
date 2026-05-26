package com.okli.warehouse_service.dto.request;

import java.time.LocalDate;

public record SupplyRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        String invoiceNumber,
        LocalDate dateSupplies,
        Long counterpartyId
) {
    public SupplyRequestDto {
        if (page == null || page < 0) page = 0;
        if (size == null || size <= 0) size = 10;

        if (sortedField == null || sortedField.isBlank())
            sortedField = "dateSupplies";

        if (sortDirection == null || sortDirection.isBlank())
            sortDirection = "asc";

        invoiceNumber = normalize(invoiceNumber);
    }

    private static String normalize(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
