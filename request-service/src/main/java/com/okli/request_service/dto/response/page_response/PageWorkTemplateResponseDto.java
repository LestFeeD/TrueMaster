package com.okli.request_service.dto.response.page_response;

import com.okli.request_service.dto.response.WorkTemplatesResponseDto;

import java.util.List;

public record PageWorkTemplateResponseDto(
        List<WorkTemplatesResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
