package com.okli.request_service.dto.client_dto;

import java.math.BigDecimal;

public record ProductClientDto(
        Long id,
        String name,
        BigDecimal retailPrice,
        BigDecimal purchasePrice,
        String unitMeasurement
) {


}
