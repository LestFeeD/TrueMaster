package com.okli.request_service.dto.response.stats;

import java.math.BigDecimal;
import java.util.List;

public record WeeklyPerformance(
        List<BigDecimal> currentMonth,
        List<BigDecimal> previousMonth
) {
}
