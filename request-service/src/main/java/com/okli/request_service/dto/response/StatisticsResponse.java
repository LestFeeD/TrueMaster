package com.okli.request_service.dto.response;

import java.math.BigDecimal;

public record StatisticsResponse(
        BigDecimal totalRevenue,   // Общая выручка
        BigDecimal cashAmount,     // Наличные
        BigDecimal cardAmount,     // Карта
        BigDecimal totalOrdersSum, // Сумма заказов
        BigDecimal supplyCosts
) {
}
