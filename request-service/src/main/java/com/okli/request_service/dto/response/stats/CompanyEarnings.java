package com.okli.request_service.dto.response.stats;

import java.math.BigDecimal;

public record CompanyEarnings(
        BigDecimal total,
        int changePercent,
        int targetPercent
) {
}
