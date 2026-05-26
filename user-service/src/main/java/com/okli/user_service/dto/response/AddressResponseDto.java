package com.okli.user_service.dto.response;

public record AddressResponseDto(
        Long id,
        String street,
        String home,
        String nameCity
) {
}
