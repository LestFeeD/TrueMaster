package com.okli.warehouse_service.dto.response.page_response;

import com.okli.warehouse_service.dto.response.ProductListDtoResponse;

import java.util.List;

public record PageProductResponseDto(
        List<ProductListDtoResponse> productListDtoResponses,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}

