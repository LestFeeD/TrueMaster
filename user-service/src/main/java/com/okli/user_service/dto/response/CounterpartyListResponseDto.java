package com.okli.user_service.dto.response;

public record CounterpartyListResponseDto(
        Long id,
        String name,
        String contactNumber,
        String email,
        AddressResponseDto addressResponseDto,
        String nameTypeCounterparty
) {
}
