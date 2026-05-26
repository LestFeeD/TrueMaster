package com.okli.user_service.dto.create;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;

public record ContractCreateDto(
        @NotNull(message = "State agreement is required")
        Long counterpartyId,
        @NotNull(message = "Name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,
        @Size(max = 20, message = "Number must not exceed 20 characters")
        String number,
        @NotNull(message = "Start date is required")
        LocalDate startDate,
        LocalDate endDate,
        @Size(max = 600, message = "Comment must not exceed 600 characters")
        String comment,
        @NotNull(message = "State agreement is required")
        Long stateAgreementId
) {
}
