package com.okli.request_service.dto.response.stats;

import java.math.BigDecimal;

public record TopProduct(
        int rank,
        String name,
        int popularity,
        BigDecimal salesPercent
) {
}
