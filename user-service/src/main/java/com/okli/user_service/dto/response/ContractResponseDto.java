package com.okli.user_service.dto.response;

import java.time.LocalDate;

public record ContractResponseDto(
         Long id,
         String name,
         String number,
         LocalDate startDate,
         LocalDate endDate,
         String comment,
         StateAgreementResponseDto stateAgreementResponseDto
) {
}
