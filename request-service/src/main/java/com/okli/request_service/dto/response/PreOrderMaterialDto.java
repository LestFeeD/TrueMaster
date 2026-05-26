package com.okli.request_service.dto.response;

import com.okli.request_service.entity.enums.DiscountType;

import java.math.BigDecimal;

public record PreOrderMaterialDto(
        Long productId,
        BigDecimal retailPrice,
        BigDecimal purchasePrice,
        Integer quantity,
        DiscountType discountType,
        BigDecimal discount
) {}
