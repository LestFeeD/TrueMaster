package com.okli.user_service.dto.update;

import jakarta.validation.constraints.Size;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;

public record ContractUpdateDto(
       @Size(max = 150, message = "Name must not exceed 150 characters")
       String name,
       @Size(max = 20, message = "Number must not exceed 20 characters")
       String number,
        LocalDate startDate,
        LocalDate endDate,
        String comment,
       MultipartFile linkFile,
        Long stateAgreementId
) {
}
