package com.okli.warehouse_service.dto.request;

public record WarehouseRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        String name
) {
    public WarehouseRequestDto {
        if (page == null || page < 0) page = 0;
        if (size == null || size <= 0) size = 10;

        if (sortedField == null || sortedField.isBlank())
            sortedField = "name";

        if (sortDirection == null || sortDirection.isBlank())
            sortDirection = "asc";

        name = normalize(name);
    }

    private static String normalize(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}

