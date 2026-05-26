package com.okli.user_service.dto.response;

public record TaskStatsResponseDto(
        long total,
        long inProgress,
        long completed
) {
}
