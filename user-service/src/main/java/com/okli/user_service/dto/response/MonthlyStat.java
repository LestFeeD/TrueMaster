package com.okli.user_service.dto.response;

public record MonthlyStat(int month, long count) {
    public MonthlyStat(Number month, Number count) {
        this(month.intValue(), count.longValue());
    }
}

