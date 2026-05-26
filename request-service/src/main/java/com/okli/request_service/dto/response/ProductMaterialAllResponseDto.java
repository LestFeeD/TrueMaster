package com.okli.request_service.dto.response;


import com.okli.request_service.dto.client_dto.ProductClientDto;

import java.math.BigDecimal;

public record ProductMaterialAllResponseDto(
        Long id,
        ProductClientDto productClientDto,
        Integer quantity,
        BigDecimal discount,
        String discountType,
        BigDecimal amount
) {
}
