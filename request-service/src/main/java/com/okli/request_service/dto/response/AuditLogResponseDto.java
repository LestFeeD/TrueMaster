package com.okli.request_service.dto.response;

import java.time.LocalDateTime;

public record AuditLogResponseDto(
        LocalDateTime dateTime,
        Long employeeId,
        String employeeName,
        String actionText
) {
}
