package com.okli.request_service.dto.response;

import java.time.LocalDate;

public record MarkOrderResponseDto(
        Long id,
        String name,
        LocalDate lastDay
) {
}
