package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.SupplierResponseDto;

import java.util.List;

public record PageSupplierResponseDto(
        List<SupplierResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
