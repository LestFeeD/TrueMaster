package com.okli.request_service.dto.response;

import java.math.BigDecimal;

public record OrderFinanceDto(
        BigDecimal amount,
        BigDecimal payment,
        BigDecimal grossProfit
) {
}
