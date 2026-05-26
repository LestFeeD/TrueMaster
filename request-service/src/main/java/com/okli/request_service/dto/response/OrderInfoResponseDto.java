package com.okli.request_service.dto.response;

import com.okli.request_service.dto.client_dto.CustomerClientDto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record OrderInfoResponseDto(
        String numberOrder,
        TypeResponseDto typeOrderDto,
        StatusResponseDto statusDto,
        List<MarkOrderResponseDto> marksOrder,
        String orderDescription,
        String reasonOrder,
        String productCondition,
        LocalDate dateOrder,
        String note,
        CustomerClientDto customerClientDto,
        List<ModelResponseDto> modelDtoList,
        OrderFinanceDto orderFinanceDto,
        List<ProductMaterialAllResponseDto> productMaterialsDtoList,
        BigDecimal sumProductMaterial,
        List<WorkAllResponseDto> workDtoList,
        BigDecimal sumWork,
        List<PaymentOrderResponseDto> paymentOrderResponseDtoList,
        BigDecimal contributed,
        List<FileOrderResponseDto> fileOrderResponseDtos
) {
}
