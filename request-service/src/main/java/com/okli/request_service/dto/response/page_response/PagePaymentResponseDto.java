package com.okli.request_service.dto.response.page_response;

import com.okli.request_service.dto.response.PaymentListResponseDto;

import java.util.List;

public record PagePaymentResponseDto(
        List<PaymentListResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
