package com.okli.request_service.dto.update;

import java.math.BigDecimal;
import java.util.List;

public record WorkUpdateDto(
        Long workTemplateId,
        BigDecimal price,
        Integer quantity,
        BigDecimal discount,
        String discountType,
        String comment,
        Long workerId
) {
}
