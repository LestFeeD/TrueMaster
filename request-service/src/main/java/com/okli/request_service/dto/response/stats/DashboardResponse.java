package com.okli.request_service.dto.response.stats;

import java.util.List;

public record DashboardResponse(
        TodayStats today,
        List<TopProduct> topProducts,
        WeeklyPerformance weeklyPerformance,
        CompanyEarnings companyEarnings,
        List<Integer> monthlyVisits
) {
}
