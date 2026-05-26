package com.okli.user_service.dto.response;

public record RequisiteResponseDto(
        Long id,
        String inn,
        String bic,
        String nameBank,
        String paymentAccount,
        String correspondentAccount,
        String nameCity,
        PassportResponseDto passportResponseDto,
        CounterpartyRequisiteResponseDto counterpartyRequisiteResponseDto
) {
}
