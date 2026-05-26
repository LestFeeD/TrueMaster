package com.okli.request_service.dto.response.page_response;

import com.okli.request_service.dto.response.ModelInfoResponseDto;
import com.okli.request_service.dto.response.ModelResponseDto;

import java.util.List;

public record PageModelResponseDto(
        List<ModelInfoResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
