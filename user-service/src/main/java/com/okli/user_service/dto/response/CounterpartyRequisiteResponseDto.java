package com.okli.user_service.dto.response;

public record CounterpartyRequisiteResponseDto(
        Long id,
        String legalName,
        String surname,
        String name,
        String patronymic,
        String actingBasis,
        String ogrn,
        String kpp,
        String okpo,
        AddressResponseDto addressResponseDto
) {
}
