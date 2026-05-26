package com.okli.user_service.dto.response;

import java.math.BigDecimal;

public record DiscountCounterpartyResponseDto(
        BigDecimal workDiscount,
        BigDecimal goodDiscount
) {
}
