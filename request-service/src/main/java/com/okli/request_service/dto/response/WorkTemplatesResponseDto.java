package com.okli.request_service.dto.response;

import java.math.BigDecimal;

public record WorkTemplatesResponseDto(

        Long id,
        String  name,

        DirectionResponseDto directionResponseDto,

        BigDecimal basePrice
) {
}
