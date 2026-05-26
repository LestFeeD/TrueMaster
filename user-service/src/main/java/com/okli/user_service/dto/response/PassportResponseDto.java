package com.okli.user_service.dto.response;

import java.time.LocalDate;
import java.util.List;

public record PassportResponseDto(
        Long id,
        String series,
        String number,
        LocalDate dateIssue,
        String unitCode,
        String issuedWhom,
        LocalDate dateBirth,
        List<PassportAddressResponseDto> passportAddressResponseDtos
) {
}
