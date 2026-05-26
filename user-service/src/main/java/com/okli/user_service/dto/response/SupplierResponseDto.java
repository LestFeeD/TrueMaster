package com.okli.user_service.dto.response;

public record SupplierResponseDto(
        Long id,
        String name,
        String contactNumber,
        String email,
        AddressResponseDto addressResponseDto
) {
}
