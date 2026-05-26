package com.okli.user_service.dto.update;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CounterpartyRequisiteUpdateDto(

        @Size(max = 150, message = "Legal name must not exceed 150 characters")
        String legalName,

        @Size(max = 30, message = "Surname must not exceed 30 characters")
        String surname,

        @Size(max = 30, message = "Name must not exceed 30 characters")
        String name,

        @Size(max = 30, message = "Patronymic must not exceed 30 characters")
        String patronymic,

        @Size(max = 200, message = "Acting basis must not exceed 200 characters")
        String actingBasis,

        @Pattern(regexp = "\\d{13,15}", message = "OGRN must be 13 to 15 digits")
        String ogrn,

        @Pattern(regexp = "\\d{9}", message = "KPP must be exactly 9 digits")
        String kpp,

        @Pattern(regexp = "\\d{8,10}", message = "OKPO must be 8 to 10 digits")
        String okpo,
        AddressUpdateDto addressUpdateDto
) {
}
