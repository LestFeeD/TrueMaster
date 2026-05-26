package com.okli.user_service.dto.update;

import com.okli.user_service.entity.enums.TypeCounterparty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CounterpartyUpdateDto(

        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,

        @Size(max = 15, message = "Contact number must not exceed 15 characters")
        @Pattern(
                regexp = "^(\\+7\\d{10}|\\+375\\d{9})$",
                message = "Номер должен быть в формате +7XXXXXXXXXX (РФ) или +375XXXXXXXXX (Беларусь)"
        )
        String contactNumber,

        @Size(max = 100, message = "Email must not exceed 100 characters")
        @Email(message = "Email must be valid")
        String email,
        String webLink,
        BigDecimal workDiscount,
        BigDecimal goodDiscount,
        TypeCounterparty typeCounterparty,
        Long typeCounteragentId,
        AddressUpdateDto addressUpdateDto,
        RequisiteUpdateDto requisiteUpdateDto,
        PassportUpdateDto passportUpdateDto,
        CounterpartyRequisiteUpdateDto counterpartyRequisiteUpdateDto
) {
}
