package com.okli.user_service.dto.create;

import com.okli.user_service.entity.enums.TypeCounterparty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 *
 * @param name
 * @param contactNumber
 * @param email
 * @param webLink
 * @param workDiscount
 * @param goodDiscount
 * @param typeCounterparty - параметр для checkbox для переключения видимости полей
 * @param typeCounteragentId
 * @param addressCreateDto
 * @param requisiteCreateDto
 * @param passportCreateDto
 * @param counterpartyRequisiteCreateDto
 */
public record CounterpartyCreateDto(

        @NotNull(message = "Name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,

        @Size(max = 15, message = "Contact number must not exceed 15 characters")
        @Pattern(
                regexp = "^\\+7\\d{10}$",
                message = "Contact number must be a valid Russian number in format +7XXXXXXXXXX"
        )
        String contactNumber,

        @Size(max = 100, message = "Email must not exceed 100 characters")
        @Email(message = "Email must be valid")
        String email,
        String webLink,
        BigDecimal workDiscount,
        BigDecimal goodDiscount,
        TypeCounterparty typeCounterparty,

        @NotNull(message = "Type of counteragent is required")
        Long typeCounteragentId,
        AddressCreateDto addressCreateDto,
        RequisiteCreateDto requisiteCreateDto,
        PassportCreateDto passportCreateDto,
        CounterpartyRequisiteCreateDto counterpartyRequisiteCreateDto
) {
}
