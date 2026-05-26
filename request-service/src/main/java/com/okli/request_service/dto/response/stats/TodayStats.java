package com.okli.request_service.dto.response.stats;

import java.math.BigDecimal;

public record TodayStats(
        BigDecimal sales,
        int salesChangePercent,
        int ordersCount,
        int ordersChangePercent,
        int soldProducts,
        int soldProductsChangePercent,
        int newEmployees,
        int newEmployeesChangePercent
) {
}
