package com.okli.request_service.dto.response;


import com.okli.request_service.dto.client_dto.EmployeeClientDto;

import java.math.BigDecimal;

public record WorkAllResponseDto(
        Long id,
        WorkTemplatesResponseDto workTemplatesResponseDto,
        BigDecimal price,
        Integer quantity,
        BigDecimal discount,
        String discountType,
        EmployeeClientDto workerResponseDto,
        BigDecimal amount
) {
}
