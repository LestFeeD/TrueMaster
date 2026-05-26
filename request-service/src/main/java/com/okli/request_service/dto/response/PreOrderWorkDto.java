package com.okli.request_service.dto.response;

import com.okli.request_service.entity.enums.DiscountType;

import java.math.BigDecimal;

public record PreOrderWorkDto(
        Long workTemplateId,
        BigDecimal price,
        Integer quantity,
        DiscountType discountType,
        BigDecimal discount
) {}

