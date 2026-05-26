package com.okli.request_service.dto.response.page_response;

import com.okli.request_service.dto.response.OrderListResponseDto;

import java.util.List;

public record PageOrderResponseDto(
        List<OrderListResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
