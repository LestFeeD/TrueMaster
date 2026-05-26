package com.okli.warehouse_service.dto.response.page_response;

import com.okli.warehouse_service.dto.response.SupplyListResponseDto;

import java.util.List;

public record PageSupplyResponseDto(
        List<SupplyListResponseDto> supplyListResponseDtos,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
